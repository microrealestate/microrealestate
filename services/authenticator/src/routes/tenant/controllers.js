import crypto from 'node:crypto';
import {
  Collections,
  Cookies,
  InternalKey,
  logger,
  Middlewares,
  Service,
  ServiceError
} from '@microrealestate/common';
import { INTERNAL_KEY_PURPOSES } from '@microrealestate/shared';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import { customAlphabet } from 'nanoid';

const OTP_LENGTH = 6;
const nanoid = customAlphabet('0123456789', OTP_LENGTH);
const OTP_REGEX = new RegExp(`^\\d{${OTP_LENGTH}}$`);

const OTP_TTL_SECONDS = 5 * 60;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_REQUESTS = 5;
const OTP_REQUESTS_WINDOW_SECONDS = 60 * 60;

const otpKey = (email) => `otp:${email}`;
const otpAttemptsKey = (email) => `otp-attempts:${email}`;
const otpRequestsKey = (email) => `otp-requests:${email}`;
const sessionKey = (sessionToken) => `session:${sessionToken}`;

/**
 * @param {import('express').Request} req
 * @param {string} secret
 * @returns {string | null}
 */
function verifiedSessionToken(req, secret) {
  const sessionToken = req.cookies.sessionToken;
  if (typeof sessionToken !== 'string' || !sessionToken) {
    return null;
  }
  try {
    jwt.verify(sessionToken, secret);
    return sessionToken;
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {number} seconds
 * @returns {Promise<number>}
 */
async function countWithExpiry(key, seconds) {
  const redis = Service.getInstance().redisClient;
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, seconds);
  }
  return count;
}

/**
 * @param {string} expected
 * @param {string} received
 * @returns {boolean}
 */
function sameCode(expected, received) {
  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(received));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * @param {string} rawPayload
 * @returns {Record<string, string>}
 */
function parseOtpPayload(rawPayload) {
  return rawPayload.split(';').reduce((acc, rawValue) => {
    const [key, value] = rawValue.split('=');
    if (key) {
      acc[key] = value;
    }
    return acc;
  }, {});
}

export const signIn = Middlewares.asyncWrapper(async (req, res) => {
  const { ACCESS_TOKEN_SECRET, EMAILER_URL } =
    Service.getInstance().envConfig.getValues();
  let { email } = req.body;
  email = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!email) {
    logger.error('missing email field');
    throw new ServiceError('missing fields', 422);
  }

  if (email.includes(';') || email.includes('=')) {
    logger.error('email contains unsupported characters');
    throw new ServiceError('unsupported email', 422);
  }

  const requests = await countWithExpiry(
    otpRequestsKey(email),
    OTP_REQUESTS_WINDOW_SECONDS
  );
  if (requests > OTP_MAX_REQUESTS) {
    logger.warn('too many sign-in codes requested for one address');
    return res.sendStatus(204);
  }

  const tenants = await Collections.Tenant.find({
    'contacts.email': email
  })?.lean();
  if (!tenants.length) {
    logger.info(`login failed for ${email} tenant not found`);
    return res.sendStatus(204);
  }

  const redis = Service.getInstance().redisClient;
  const otp = nanoid();
  const createdAt = Date.now();
  const expiresAt = createdAt + OTP_TTL_SECONDS * 1000;
  await redis.set(
    otpKey(email),
    `createdAt=${createdAt};expiresAt=${expiresAt};email=${email};otp=${otp}`,
    { expiration: { type: 'EX', value: OTP_TTL_SECONDS } }
  );
  await redis.del(otpAttemptsKey(email));

  logger.debug(
    `create a new OTP for email ${email} and domain ${req.hostname}`
  );

  try {
    await axios.post(
      `${EMAILER_URL}/otp`,
      {
        templateName: 'otp',
        recordId: email,
        params: {
          otp
        }
      },
      {
        headers: {
          [InternalKey.HEADER]: InternalKey.generate(
            ACCESS_TOKEN_SECRET,
            INTERNAL_KEY_PURPOSES.EMAILER_ROUTES
          ),
          'Accept-Language': req.rawLocale.code
        }
      }
    );
  } catch (error) {
    logger.error('cannot send otp email to tenant', error);
  }

  res.sendStatus(204);
});

export const signOut = Middlewares.asyncWrapper(async (req, res) => {
  const { ACCESS_TOKEN_SECRET } = Service.getInstance().envConfig.getValues();
  const cookieAttrs = Cookies.getTokenCookieAttributes(req);
  const sessionToken = verifiedSessionToken(req, ACCESS_TOKEN_SECRET);
  logger.debug('remove a session token');
  if (sessionToken) {
    await Service.getInstance().redisClient.del(sessionKey(sessionToken));
  }
  res.clearCookie('sessionToken', cookieAttrs);
  res.sendStatus(204);
});

export const signedIn = Middlewares.asyncWrapper(async (req, res) => {
  const { ACCESS_TOKEN_SECRET, PRODUCTION } =
    Service.getInstance().envConfig.getValues();
  const cookieAttrs = Cookies.getTokenCookieAttributes(req);
  const { otp, email: rawEmail } = req.query;
  if (
    typeof otp !== 'string' ||
    !OTP_REGEX.test(otp) ||
    typeof rawEmail !== 'string' ||
    !rawEmail.trim()
  ) {
    throw new ServiceError('invalid otp', 401);
  }
  const email = rawEmail.trim().toLowerCase();
  const redis = Service.getInstance().redisClient;

  const attempts = await countWithExpiry(
    otpAttemptsKey(email),
    OTP_TTL_SECONDS
  );
  if (attempts > OTP_MAX_ATTEMPTS) {
    await redis.del(otpKey(email));
    throw new ServiceError('invalid otp', 401);
  }

  const rawPayload = await redis.get(otpKey(email));
  if (!rawPayload) {
    throw new ServiceError(
      'email not found for the given otp. Code already used',
      401
    );
  }

  const payload = parseOtpPayload(rawPayload);

  if (!payload.otp || !sameCode(payload.otp, otp)) {
    throw new ServiceError('invalid otp', 401);
  }

  if ((await redis.del(otpKey(email))) === 0) {
    throw new ServiceError(
      'email not found for the given otp. Code already used',
      401
    );
  }
  await redis.del(otpAttemptsKey(email));

  const now = Date.now();
  const expiresAt = Number(payload.expiresAt) || 0;
  if (now > expiresAt) {
    logger.debug('otp XXXX has expired');
    throw new ServiceError('invalid otp', 401);
  }

  const tenants = await Collections.Tenant.find(
    { 'contacts.email': payload.email },
    { _id: 1, name: 1, contacts: 1 }
  ).lean();

  const name = tenantDisplayName(tenants, payload.email);
  const tenant = { email: payload.email, ...(name ? { name } : {}) };
  const sessionSeconds = PRODUCTION ? 30 * 60 : 12 * 60 * 60;
  const sessionToken = jwt.sign(
    { type: 'tenant', tenant },
    ACCESS_TOKEN_SECRET,
    {
      expiresIn: sessionSeconds
    }
  );
  await redis.set(sessionKey(sessionToken), payload.email, {
    expiration: { type: 'EX', value: sessionSeconds }
  });
  res.cookie('sessionToken', sessionToken, {
    ...cookieAttrs,
    maxAge: sessionSeconds * 1000
  });
  res.json({ sessionToken });
});

function tenantDisplayName(tenants, email) {
  const normalizedEmail = email?.trim().toLowerCase();
  for (const tenant of tenants) {
    const contact = tenant.contacts?.find(
      (c) => c.email?.trim().toLowerCase() === normalizedEmail
    );
    const contactName = contact?.name?.trim();
    if (contactName) {
      return contactName;
    }
  }
  return tenants[0]?.name?.trim() || undefined;
}

export const getSession = Middlewares.asyncWrapper(async (req, res) => {
  const { ACCESS_TOKEN_SECRET } = Service.getInstance().envConfig.getValues();
  const sessionToken = verifiedSessionToken(req, ACCESS_TOKEN_SECRET);
  if (!sessionToken) {
    throw new ServiceError('invalid token', 401);
  }

  const email = await Service.getInstance().redisClient.get(
    sessionKey(sessionToken)
  );
  if (!email) {
    logger.error('email not found for the given session token');
    throw new ServiceError('invalid token', 401);
  }

  const name = jwt.decode(sessionToken)?.tenant?.name;

  return res.json(name ? { email, name } : { email });
});

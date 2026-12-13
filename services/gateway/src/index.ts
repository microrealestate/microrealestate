import type { ClientRequest } from 'node:http';
import {
  EnvironmentConfig,
  formatError,
  logger,
  Middlewares,
  Service,
  ServiceError,
  type ServiceType
} from '@microrealestate/common';
import axios from 'axios';
import type { Application, Request, Response } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import rateLimit from 'express-rate-limit';
import type { SlowDownRequestHandler } from 'express-slow-down';
import slowDown from 'express-slow-down';
import { createProxyMiddleware } from 'http-proxy-middleware';

const underPath = (prefix: string) => (pathname: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);
const LANDLORD_BASE_PATH = '/landlord';
const TENANT_BASE_PATH = '/tenant';

const isNextDevAsset = (path: string) =>
  path.includes('/_next/') || path.includes('/__nextjs_');

const generalLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    process.env.NODE_ENV === 'development' && isNextDevAsset(req.path ?? ''),
  handler: (request: Request, response: Response) => {
    logger.warn(`general rate limit exceeded for ${request.ip}`);
    response.sendStatus(429);
  }
});

const authLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path?.indexOf('/session') !== -1 ||
    req.path?.indexOf('/refreshtoken') !== -1 ||
    req.path?.indexOf('/signout') !== -1 ||
    req.path?.indexOf('/signup/status') !== -1,
  handler: (request: Request, response: Response) => {
    logger.warn(`auth rate limit exceeded for ${request.ip}`);
    response.sendStatus(429);
  }
});

const otpLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    !req.path?.includes('/tenant/signin') &&
    !req.path?.includes('/tenant/signedin'),
  handler: (request: Request, response: Response) => {
    logger.warn(`OTP rate limit exceeded for ${request.ip}`);
    response.sendStatus(429);
  }
});

const forgotPasswordLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.path?.includes('/landlord/forgotpassword'),
  handler: (request: Request, response: Response) => {
    logger.warn(`forgot password rate limit exceeded for ${request.ip}`);
    response.sendStatus(429);
  }
});

const CONNECTION_TEST_PATHS = ['/test-smtp'];

const connectionTestLimiter: RateLimitRequestHandler = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    !CONNECTION_TEST_PATHS.some((path) => req.path?.includes(path)),
  handler: (request: Request, response: Response) => {
    logger.warn(`connection test rate limit exceeded for ${request.ip}`);
    response.sendStatus(429);
  }
});

const authSpeedLimiter: SlowDownRequestHandler = slowDown({
  windowMs: 10 * 60 * 1000,
  delayAfter: 2,
  delayMs: (hits) => (hits - 2) * 2000,
  maxDelayMs: 10000,
  skipSuccessfulRequests: true,
  skip: (req) =>
    req.path?.indexOf('/session') !== -1 ||
    req.path?.indexOf('/refreshtoken') !== -1 ||
    req.path?.indexOf('/signout') !== -1 ||
    req.path?.indexOf('/signup/status') !== -1
});

Main();

async function onStartUp(application: Application) {
  const config = Service.getInstance().envConfig.getValues();
  application.set('trust proxy', config.TRUST_PROXY);
  application.use(generalLimiter);
  application.use((_req, res, next) => {
    if (config.PRODUCTION) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains'
      );
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  application.use(['/api', '/tenantapi'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  if (config.LOGGER_LEVEL === 'debug') {
    application.get('/ip', (req, res) => res.send(req.ip));
  }
  exposeHealthCheck(application);
  exposeServices(application);
  exposeFrontends(application);
}

async function Main() {
  let service: ServiceType | null = null;
  try {
    service = Service.getInstance(
      new EnvironmentConfig({
        PORT: Number(process.env.PORT) || 8080,
        TRUST_PROXY: process.env.TRUST_PROXY || 'uniquelocal',
        AUTHENTICATOR_URL: process.env.AUTHENTICATOR_URL,
        API_URL: process.env.API_URL,
        PDFGENERATOR_URL: process.env.PDFGENERATOR_URL,
        EMAILER_URL: process.env.EMAILER_URL,
        RESETSERVICE_URL: process.env.RESETSERVICE_URL,
        LANDLORD_FRONTEND_URL: process.env.LANDLORD_FRONTEND_URL,
        TENANT_FRONTEND_URL: process.env.TENANT_FRONTEND_URL,
        TENANTAPI_URL: process.env.TENANTAPI_URL
      })
    );
    await service.init({
      name: 'Gateway',
      useRequestParsers: false,
      exposeHealthCheck: false,
      onStartUp
    });
    await service.startUp();
  } catch (error) {
    logger.error(formatError(error as Error));
    service?.shutDown(-1);
  }
}

function stripInternalHeaders(proxyReq: ClientRequest) {
  proxyReq.removeHeader('x-session');
}

function exposeFrontends(application: Application) {
  const config = Service.getInstance().envConfig.getValues();
  application.use(
    createProxyMiddleware({
      target: config.LANDLORD_FRONTEND_URL,
      pathFilter: underPath(LANDLORD_BASE_PATH),
      ws: true,
      logger,
      on: { proxyReq: stripInternalHeaders }
    })
  );

  application.use(
    createProxyMiddleware({
      target: config.TENANT_FRONTEND_URL,
      pathFilter: underPath(TENANT_BASE_PATH),
      ws: true,
      logger,
      on: { proxyReq: stripInternalHeaders }
    })
  );
}

function exposeServices(application: Application) {
  const config = Service.getInstance().envConfig.getValues();
  application.use(
    '/api/v2/authenticator',
    authSpeedLimiter,
    authLimiter,
    otpLimiter,
    forgotPasswordLimiter,
    createProxyMiddleware({
      target: config.AUTHENTICATOR_URL,
      logger
    })
  );

  application.use(
    createProxyMiddleware({
      target: config.PDFGENERATOR_URL,
      pathFilter: underPath('/api/v2/documents'),
      pathRewrite: { '^/api/v2': '' },
      logger
    })
  );

  application.use(
    createProxyMiddleware({
      target: config.PDFGENERATOR_URL,
      pathFilter: underPath('/api/v2/templates'),
      pathRewrite: { '^/api/v2': '' },
      logger
    })
  );

  application.use(
    '/api/v2',
    connectionTestLimiter,
    createProxyMiddleware({
      target: config.API_URL,
      logger
    })
  );

  application.use(
    '/tenantapi',
    createProxyMiddleware({
      target: config.TENANTAPI_URL,
      logger
    })
  );

  if (!config.PRODUCTION && config.RESETSERVICE_URL) {
    application.use(
      createProxyMiddleware({
        target: config.RESETSERVICE_URL,
        pathFilter: underPath('/api/reset'),
        pathRewrite: { '^/api': '' },
        logger
      })
    );
  }
}

function exposeHealthCheck(application: Application) {
  application.get(
    '/health',
    Middlewares.asyncWrapper(async (_req: Request, res: Response) => {
      const config = Service.getInstance().envConfig.getValues();

      const serviceEndpoints = [
        config.AUTHENTICATOR_URL,
        config.API_URL,
        config.TENANTAPI_URL,
        config.PDFGENERATOR_URL,
        config.EMAILER_URL
      ];

      if (!config.PRODUCTION) {
        serviceEndpoints.push(config.RESETSERVICE_URL);
      }

      const notDefinedEnpoints = serviceEndpoints.filter(
        (endpoint) => !endpoint
      );
      if (notDefinedEnpoints.length) {
        throw new ServiceError(
          `${notDefinedEnpoints.join(', ')} env ${
            notDefinedEnpoints.length > 1 ? 'are' : 'is'
          } not defined`,
          500
        );
      }

      const endpoints = serviceEndpoints.map((endpoint) => {
        const url = new URL(endpoint as string);
        return `${url.origin}/health`;
      });

      endpoints.push(
        `${config.LANDLORD_FRONTEND_URL}${LANDLORD_BASE_PATH}/health`
      );
      endpoints.push(`${config.TENANT_FRONTEND_URL}${TENANT_BASE_PATH}/health`);

      const results = await Promise.all(
        endpoints.map(async (endpoint) => {
          try {
            const response = await axios.get(endpoint);
            return { status: response.status };
          } catch (error) {
            return { status: 500, error };
          }
        })
      );
      results.forEach((result, index) => {
        if (result.status !== 200) {
          logger.error(
            `${result.status} GET ${endpoints[index]}\n\t${result.error}`
          );
        } else {
          logger.info(`${result.status} GET ${endpoints[index]}`);
        }
      });
      if (results.some((result) => result.status !== 200)) {
        throw new ServiceError('Some services are down', 500);
      }

      res.status(200).send('OK');
    })
  );
}

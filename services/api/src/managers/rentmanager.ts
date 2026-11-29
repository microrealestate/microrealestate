import {
  Collections,
  DateFormat,
  formatError,
  Leases,
  logger,
  type Middlewares,
  Service,
  ServiceError
} from '@microrealestate/common';
import type { API, Rent } from '@microrealestate/shared';
import axios from 'axios';
import type { Moment } from 'moment';
import moment from 'moment';
import {
  findRentsDue,
  findTenantRents,
  type LeanTenant,
  MAX_PERIOD_DAYS,
  parsePeriod,
  rentsOverview
} from '../queries/rents';
import * as Contract from './contract';
import * as FD from './frontdata';

type Realm = NonNullable<Express.Request['realm']>;

function acceptLanguageHeader(raw: string | string[] | undefined): string {
  if (Array.isArray(raw)) {
    return raw[0] ?? '';
  }
  return raw ?? '';
}

function toRentView(
  ...args: Parameters<typeof FD.toRentData>
): API.Landlord.Rent.RentViewData {
  return FD.toRentData(...args);
}

type EmailStatusByTenant = Record<
  string,
  Record<number, Record<string, API.Landlord.Rent.RentEmailSendRecord[]>>
>;

async function _getEmailStatus(
  authorizationHeader: string | undefined,
  locale: string,
  startTerm: number,
  endTerm?: number
): Promise<EmailStatusByTenant> {
  const { EMAILER_URL } = Service.getInstance().envConfig.getValues();
  try {
    let emailEndPoint = `${EMAILER_URL}/status/${startTerm}`;
    if (endTerm !== undefined) {
      emailEndPoint = `${EMAILER_URL}/status/${startTerm}/${endTerm}`;
    }
    const response = await axios.get<API.Emailer.GetStatus.ResponseBody>(
      emailEndPoint,
      {
        headers: {
          authorization: authorizationHeader,
          'Accept-Language': locale
        }
      }
    );
    logger.debug('email statuses fetched');
    return response.data.reduce<EmailStatusByTenant>((acc, status) => {
      const term = status.params?.term;
      if (!status.sentDate || !status.sentTo || !term) {
        return acc;
      }
      const byTerm = acc[status.recordId] ?? {};
      acc[status.recordId] = byTerm;
      const byName = byTerm[term] ?? {};
      byTerm[term] = byName;
      const sent = byName[status.templateName] ?? [];
      byName[status.templateName] = sent;
      sent.push({ sentTo: status.sentTo, sentDate: status.sentDate });
      return acc;
    }, {});
  } catch (error: unknown) {
    logger.error(formatError(error));
    if (
      typeof error === 'object' &&
      error !== null &&
      'data' in error &&
      (error as { data: unknown }).data !== undefined
    ) {
      throw (error as { data: unknown }).data;
    }
    throw error;
  }
}

async function _getRentsDue(
  authorizationHeader: string | undefined,
  locale: string,
  realm: Realm,
  start: Moment,
  end: Moment
): Promise<API.Landlord.Rent.GetRents.ResponseBody> {
  const dueRents = await findRentsDue(String(realm._id), start, end);
  const overview = rentsOverview(dueRents);
  if (!dueRents.length) {
    return { overview, rents: [] };
  }

  const terms = dueRents.map(({ rent }) => rent.term);
  const emailStatus = await _getEmailStatus(
    authorizationHeader,
    locale,
    Math.min(...terms),
    Math.max(...terms)
  ).catch((error: unknown) => {
    logger.error(formatError(error));
    return {} as EmailStatusByTenant;
  });

  const rents = dueRents.map(({ occupant, rent }) =>
    toRentView(rent, occupant, emailStatus[occupant._id]?.[rent.term])
  );
  return { overview, rents };
}

async function _updateByTerm(
  authorizationHeader: string | undefined,
  locale: string,
  realm: Realm,
  term: string,
  paymentData: API.Landlord.Rent.PatchRentPaymentRequestBody
): Promise<API.Landlord.Rent.RentViewData> {
  if (!paymentData.promo && Number(paymentData.promo) <= 0) {
    paymentData.promo = 0;
    paymentData.notepromo = null;
  }

  if (!paymentData.extracharge && Number(paymentData.extracharge) <= 0) {
    paymentData.extracharge = 0;
    paymentData.noteextracharge = null;
  }

  const occupantRaw = await Collections.Tenant.findOne({
    _id: paymentData._id,
    realmId: realm._id
  }).lean();

  if (!occupantRaw) {
    throw new ServiceError('tenant not found', 404);
  }

  const occupant = occupantRaw as LeanTenant;

  if (!occupant.beginDate || !occupant.endDate) {
    throw new ServiceError('tenant has no contract dates', 500);
  }
  const contract: Contract.Contract = {
    rentFrequency: await Leases.findRentFrequency(
      String(realm._id),
      occupant.leaseId
    ),
    begin: occupant.beginDate,
    end: occupant.endDate,
    discount: occupant.discount || 0,
    vatRate: occupant.vatRatio,
    properties: occupant.properties,
    rents: occupant.rents as Rent[]
  };

  const settlements: Contract.Settlement = {
    payments: [],
    debts: [],
    discounts: [],
    description: ''
  };

  if (paymentData.payments?.length) {
    settlements.payments = paymentData.payments
      .filter(({ amount }) => amount && Number(amount) > 0)
      .map((payment) => ({
        date: DateFormat.formatDate(payment.date) ?? '',
        amount: Number(payment.amount),
        type: payment.type || '',
        reference: payment.reference || '',
        description: payment.description || ''
      })) as Contract.Settlement['payments'];
  }

  if (paymentData.promo) {
    settlements.discounts = settlements.discounts ?? [];
    settlements.discounts.push({
      origin: 'settlement',
      description: paymentData.notepromo || '',
      amount:
        paymentData.promo * (contract.vatRate ? 1 / (1 + contract.vatRate) : 1)
    });
  }

  if (paymentData.extracharge) {
    settlements.debts = settlements.debts ?? [];
    settlements.debts.push({
      description: paymentData.noteextracharge || '',
      amount:
        paymentData.extracharge *
        (contract.vatRate ? 1 / (1 + contract.vatRate) : 1)
    });
  }

  if (paymentData.description) {
    settlements.description = paymentData.description;
  }

  const paidContract = Contract.payTerm(contract, term, settlements);
  occupant.rents = paidContract.rents ?? [];

  const emailStatus =
    (await _getEmailStatus(authorizationHeader, locale, Number(term)).catch(
      (error: unknown) => {
        logger.error(formatError(error));
        return {} as EmailStatusByTenant;
      }
    )) || {};

  const savedOccupantRaw = await Collections.Tenant.findOneAndUpdate(
    {
      _id: occupant._id,
      realmId: realm._id
    },
    occupant,
    { new: true }
  )
    .populate('leaseId')
    .lean();

  if (!savedOccupantRaw) {
    throw new ServiceError('tenant not found', 404);
  }

  const savedOccupant = savedOccupantRaw as LeanTenant;

  const rent = savedOccupant.rents.find((r) => r.term === Number(term));
  if (!rent) {
    throw new ServiceError('rent not found', 404);
  }

  return toRentView(
    rent,
    savedOccupant,
    emailStatus[String(savedOccupant._id)]?.[Number(term)]
  );
}

export const updateByTerm: Middlewares.AsyncRequestHandler<
  API.Landlord.Rent.PatchPaymentByTerm.RequestParams,
  API.Landlord.Rent.PatchPaymentByTerm.ResponseBody,
  API.Landlord.Rent.PatchPaymentByTerm.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) {
    throw new ServiceError('Realm not found', 500);
  }
  const term = req.params.term;
  const authorizationHeader = req.headers.authorization;
  const locale = acceptLanguageHeader(req.headers['accept-language']);
  const paymentData = req.body;

  res.json(
    await _updateByTerm(authorizationHeader, locale, realm, term, paymentData)
  );
};

export const rentsOfOccupant: Middlewares.AsyncRequestHandler<
  API.Landlord.Rent.GetTenantRents.RequestParams,
  API.Landlord.Rent.GetTenantRents.ResponseBody,
  API.Landlord.Rent.GetTenantRents.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) {
    throw new ServiceError('Realm not found', 500);
  }
  const { id } = req.params;
  const term = Number(moment().format('YYYYMMDDHH'));

  const dbOccupants = await findTenantRents(String(realm._id), id);
  if (!dbOccupants.length) {
    res.sendStatus(404);
    return;
  }

  const dbOccupant = dbOccupants[0];
  if (!dbOccupant) {
    res.sendStatus(404);
    return;
  }

  const rentsToReturn = dbOccupant.rents.map((currentRent) => {
    const rent = toRentView(currentRent);
    if (currentRent.term === term) {
      rent.active = 'active';
    }
    rent.vatRatio = dbOccupant.vatRatio;
    return rent;
  });

  res.json({
    occupant: FD.toOccupantData(dbOccupant) as API.Landlord.Tenant.OccupantData,
    rents: rentsToReturn
  });
};

export const rentOfOccupantByTerm: Middlewares.AsyncRequestHandler<
  API.Landlord.Rent.GetTenantRentByTerm.RequestParams,
  API.Landlord.Rent.GetTenantRentByTerm.ResponseBody,
  API.Landlord.Rent.GetTenantRentByTerm.RequestBody
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) {
    throw new ServiceError('Realm not found', 500);
  }
  const { id, term } = req.params;

  res.json(
    await _rentOfOccupant(
      req.headers.authorization,
      acceptLanguageHeader(req.headers['accept-language']),
      realm,
      id,
      term
    )
  );
};

async function _rentOfOccupant(
  authorizationHeader: string | undefined,
  locale: string,
  realm: Realm,
  tenantId: string,
  term: string
): Promise<API.Landlord.Rent.RentViewData> {
  const [dbOccupants = [], emailStatus = {}] = await Promise.all([
    findTenantRents(String(realm._id), tenantId, Number(term)).catch(
      (error: unknown) => {
        logger.error(formatError(error));
        return [] as LeanTenant[];
      }
    ),
    _getEmailStatus(authorizationHeader, locale, Number(term)).catch(
      (error: unknown) => {
        logger.error(formatError(error));
        return {} as EmailStatusByTenant;
      }
    )
  ]);

  if (!dbOccupants.length) {
    throw new ServiceError('tenant not found', 404);
  }
  const dbOccupant = dbOccupants[0];
  if (!dbOccupant) {
    throw new ServiceError('tenant not found', 404);
  }

  const firstRent = dbOccupant.rents[0];
  if (!firstRent) {
    throw new ServiceError('rent not found', 404);
  }
  const rent = toRentView(
    firstRent,
    dbOccupant,
    emailStatus[dbOccupant._id]?.[firstRent.term]
  );
  if (rent.term === Number(moment().format('YYYYMMDDHH'))) {
    rent.active = 'active';
  }
  rent.vatRatio = dbOccupant.vatRatio;

  return rent;
}

export const list: Middlewares.AsyncRequestHandler<
  API.Landlord.Rent.GetRents.RequestParams,
  API.Landlord.Rent.GetRents.ResponseBody,
  API.Landlord.Rent.GetRents.RequestBody,
  API.Landlord.Rent.GetRents.RequestQuery
> = async (req, res) => {
  const realm = req.realm;
  if (!realm) {
    throw new ServiceError('Realm not found', 500);
  }

  const { start, end } = parsePeriod(req.query, MAX_PERIOD_DAYS);

  res.json(
    await _getRentsDue(
      req.headers.authorization,
      acceptLanguageHeader(req.headers['accept-language']),
      realm,
      start,
      end
    )
  );
};

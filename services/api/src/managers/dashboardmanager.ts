import {
  Collections,
  DateFormat,
  logger,
  type Middlewares,
  ServiceError
} from '@microrealestate/common';
import { type API, isPeriodUnit } from '@microrealestate/shared';
import moment from 'moment';
import type { PipelineStage } from 'mongoose';
import {
  findRentsDue,
  latestRentByTenant,
  MAX_PERIOD_DAYS,
  newBalance,
  parsePeriod,
  rentsByBar,
  rentsOverview
} from '../queries/rents';

function _validateYear(year: string): boolean {
  const value = parseInt(year, 10);
  return !Number.isNaN(value) && value >= 1000 && value <= 9999;
}

export const tenantCount: Middlewares.AsyncRequestHandler<
  API.Landlord.Dashboard.GetTenantsCount.RequestParams,
  API.Landlord.Dashboard.GetTenantsCount.ResponseBody
> = async (req, res) => {
  const { year } = req.params;
  if (!_validateYear(year)) {
    throw new ServiceError(
      'Invalid year format. Year must be a 4-digit number.',
      400
    );
  }

  try {
    const beginOfYear = moment(`${year}-01-01`);
    const endOfYear = moment(`${year}-12-31`).endOf('day');

    const pipeline: PipelineStage[] = [
      {
        $match: {
          realmId: req.realm?._id,
          beginDate: { $lte: endOfYear.format(DateFormat.DATE_FORMAT) }
        }
      },
      {
        $project: {
          endDateOrTerminationDate: {
            $ifNull: ['$terminationDate', '$endDate']
          }
        }
      },
      {
        $match: {
          endDateOrTerminationDate: {
            $gte: beginOfYear.format(DateFormat.DATE_FORMAT)
          }
        }
      },
      {
        $count: 'count'
      }
    ];

    const [result] = await Collections.Tenant.aggregate<{ count: number }>(
      pipeline
    );
    res.json({ count: result?.count || 0 });
  } catch (error) {
    logger.error(`Error counting tenants for year ${year}:`, error);
    throw new ServiceError('Failed to count tenants', 500);
  }
};

export const propertyCount: Middlewares.AsyncRequestHandler<
  Record<string, never>,
  API.Landlord.Dashboard.GetPropertiesCount.ResponseBody
> = async (req, res) => {
  try {
    const count = await Collections.Property.countDocuments({
      realmId: req.realm?._id,
      availableForRent: true
    });

    res.json({ count });
  } catch (error) {
    logger.error('Error counting properties:', error);
    throw new ServiceError('Failed to count properties', 500);
  }
};

export const occupancyRate: Middlewares.AsyncRequestHandler<
  API.Landlord.Dashboard.GetOccupancyRate.RequestParams,
  API.Landlord.Dashboard.GetOccupancyRate.ResponseBody
> = async (req, res) => {
  const { year } = req.params;
  if (!_validateYear(year)) {
    throw new ServiceError(
      'Invalid year format. Year must be a 4-digit number.',
      400
    );
  }

  try {
    const beginOfYear = moment(`${year}-01-01`);
    const endOfYear = moment(`${year}-12-31`).endOf('day');

    const rentablePropertyIds = (
      await Collections.Property.find(
        { realmId: req.realm?._id, availableForRent: true },
        { _id: 1 }
      ).lean()
    ).map(({ _id }) => String(_id));
    const propertyCount = rentablePropertyIds.length;

    const beginOfYearStr = beginOfYear.format(DateFormat.DATE_FORMAT);
    const endOfYearStr = endOfYear.format(DateFormat.DATE_FORMAT);
    const pipeline: PipelineStage[] = [
      {
        $match: {
          realmId: req.realm?._id,
          beginDate: { $lte: endOfYearStr },
          $or: [
            { terminationDate: { $gte: beginOfYearStr } },
            { endDate: { $gte: beginOfYearStr } }
          ],
          $nor: [
            { endDate: { $lt: beginOfYearStr } },
            { terminationDate: { $lt: beginOfYearStr } }
          ]
        }
      },
      {
        $unwind: '$properties'
      },
      {
        $match: { 'properties.propertyId': { $in: rentablePropertyIds } }
      },
      {
        $group: {
          _id: '$properties.propertyId'
        }
      },
      {
        $count: 'uniqueRentedProperties'
      }
    ];

    const [rentedResult] = await Collections.Tenant.aggregate<{
      uniqueRentedProperties: number;
    }>(pipeline);
    const uniqueRentedProperties = rentedResult?.uniqueRentedProperties || 0;

    const rate = propertyCount > 0 ? uniqueRentedProperties / propertyCount : 0;
    res.json({
      rate,
      occupiedCount: uniqueRentedProperties,
      propertyCount
    });
  } catch (error) {
    logger.error(`Error calculating occupancy rate for year ${year}:`, error);
    throw new ServiceError('Failed to calculate occupancy rate', 500);
  }
};

function _realmId(req: Express.Request): string {
  if (!req.realm) {
    throw new ServiceError('Realm not found', 500);
  }
  return String(req.realm._id);
}

const _round = (amount: number) => Math.round(amount * 100) / 100;

export const revenues: Middlewares.AsyncRequestHandler<
  Record<string, never>,
  API.Landlord.Dashboard.GetRevenues.ResponseBody,
  unknown,
  API.Landlord.Dashboard.GetRevenues.RequestQuery
> = async (req, res) => {
  const { start, end } = parsePeriod(req.query, MAX_PERIOD_DAYS);
  const realmId = _realmId(req);

  try {
    const overview = rentsOverview(
      await findRentsDue(realmId, start, end),
      end
    );
    res.json({
      paid: _round(overview.totalPaid),
      notPaid: _round(overview.totalNotPaid),
      paidCount: overview.countPaid,
      partiallyPaidCount: overview.countPartiallyPaid,
      notPaidCount: overview.countNotPaid
    });
  } catch (error) {
    logger.error(
      `Error calculating revenues for ${req.query.from} - ${req.query.to}:`,
      error
    );
    throw new ServiceError('Failed to calculate revenues', 500);
  }
};

const MAX_BREAKDOWN_DAYS = 5 * 366;

export const revenuesBreakdown: Middlewares.AsyncRequestHandler<
  Record<string, never>,
  API.Landlord.Dashboard.GetRevenuesBreakdown.ResponseBody,
  unknown,
  API.Landlord.Dashboard.GetRevenuesBreakdown.RequestQuery
> = async (req, res) => {
  const { start, end } = parsePeriod(req.query, MAX_BREAKDOWN_DAYS);
  const { unit } = req.query;
  if (!isPeriodUnit(unit)) {
    throw new ServiceError('unknown period unit', 422);
  }
  const realmId = _realmId(req);

  try {
    const dueRents = await findRentsDue(realmId, start, end);
    const result = rentsByBar(dueRents, start, end, unit).map(
      ({ period, end: barEnd, dueRents: barRents }) => {
        const overview = rentsOverview(barRents, barEnd);
        return {
          period,
          paid: _round(overview.totalPaid),
          notPaid: -_round(overview.totalNotPaid)
        };
      }
    );
    res.json(result);
  } catch (error) {
    logger.error(
      `Error calculating revenues breakdown for ${req.query.from} - ${req.query.to}:`,
      error
    );
    throw new ServiceError('Failed to calculate revenues breakdown', 500);
  }
};

const TOP_UNPAID_COUNT = 5;

export const topUnpaid: Middlewares.AsyncRequestHandler<
  Record<string, never>,
  API.Landlord.Dashboard.GetTopUnpaid.ResponseBody,
  unknown,
  API.Landlord.Dashboard.GetTopUnpaid.RequestQuery
> = async (req, res) => {
  const { start, end } = parsePeriod(req.query, MAX_PERIOD_DAYS);
  const realmId = _realmId(req);

  try {
    const latest = latestRentByTenant(await findRentsDue(realmId, start, end));

    const result = [...latest.values()]
      .map(({ occupant, rent }) => ({
        tenant: {
          _id: occupant._id,
          name: occupant.name,
          reference: occupant.reference
        },
        balance: newBalance(rent),
        rent
      }))
      .filter(({ balance }) => balance < 0)
      .sort((a, b) => a.balance - b.balance)
      .slice(0, TOP_UNPAID_COUNT);
    res.json(result);
  } catch (error) {
    logger.error(
      `Error fetching top unpaid tenants for ${req.query.from} - ${req.query.to}:`,
      error
    );
    throw new ServiceError('Failed to fetch top unpaid tenants', 500);
  }
};

export const contractsNearRenewal: Middlewares.AsyncRequestHandler<
  Record<string, string>,
  API.Landlord.Dashboard.GetContractsNearRenewal.ResponseBody,
  unknown,
  API.Landlord.Dashboard.GetContractsNearRenewal.RequestQuery
> = async (req, res) => {
  try {
    const { days } = req.query;
    const daysThreshold = days ? parseInt(days, 10) : 90;
    const now = moment().startOf('day');
    const thresholdDate = moment().startOf('day').add(daysThreshold, 'days');

    const nowStr = now.format(DateFormat.DATE_FORMAT);
    const thresholdStr = thresholdDate.format(DateFormat.DATE_FORMAT);
    const pipeline: PipelineStage[] = [
      {
        $match: {
          realmId: req.realm?._id,
          beginDate: { $lte: nowStr },
          endDate: {
            $gte: nowStr,
            $lte: thresholdStr
          },
          terminationDate: { $in: [null, undefined] },
          leaseId: { $exists: true, $nin: [null, ''] }
        }
      },
      {
        $lookup: {
          from: 'leases',
          let: { tenant_leaseId: '$leaseId' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: [{ $toString: '$_id' }, '$$tenant_leaseId'] }
              }
            },
            { $project: { _id: 0, autoRenew: 1 } }
          ],
          as: 'lease'
        }
      },
      {
        $addFields: {
          endDateParsed: {
            $dateFromString: {
              dateString: '$endDate',
              format: '%Y-%m-%dT%H:%M'
            }
          }
        }
      },
      {
        $addFields: {
          daysRemaining: {
            $subtract: [
              { $dateTrunc: { date: '$endDateParsed', unit: 'day' } },
              { $dateTrunc: { date: now.toDate(), unit: 'day' } }
            ]
          }
        }
      },
      {
        $project: {
          _id: '$_id',
          name: '$name',
          reference: '$reference',
          beginDate: '$beginDate',
          endDate: '$endDate',
          leaseId: '$leaseId',
          autoRenew: {
            $ifNull: [{ $first: '$lease.autoRenew' }, false]
          },
          daysRemaining: {
            $divide: ['$daysRemaining', 86400000]
          }
        }
      },
      {
        $sort: { daysRemaining: 1 }
      }
    ];

    const result = await Collections.Tenant.aggregate<{
      _id: string;
      name: string;
      reference: string;
      beginDate: string;
      endDate: string;
      leaseId: string;
      autoRenew: boolean;
      daysRemaining: number;
    }>(pipeline);

    res.json(
      result.map((tenant) => ({
        ...tenant,
        daysRemaining: Math.ceil(tenant.daysRemaining)
      }))
    );
  } catch (error) {
    logger.error('Error fetching contracts near renewal:', error);
    throw new ServiceError('Failed to fetch contracts near renewal', 500);
  }
};

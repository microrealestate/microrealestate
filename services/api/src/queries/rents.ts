import { Collections, DateFormat, ServiceError } from '@microrealestate/common';
import type {
  API,
  LeaseType,
  PeriodUnit,
  Rent,
  TenantType
} from '@microrealestate/shared';
import { rentDueDate } from '@microrealestate/shared';
import moment, { type Moment } from 'moment';

export type LeanTenant = TenantType & { _id: string };

export type DueRent = { occupant: LeanTenant; rent: Rent; dueDate: Date };

const OLDEST_DUE_TERM_YEARS = 2;

const toTerm = (date: Moment) => Number(date.format('YYYYMMDDHH'));

export function rentDueDateOf(
  rent: Pick<Rent, 'term'>,
  occupant: TenantType
): Date | undefined {
  const lease = occupant.leaseId;
  if (!lease || typeof lease !== 'object') return undefined;
  const beginDate = occupant.beginDate
    ? moment(occupant.beginDate, DateFormat.DATE_FORMAT).toDate()
    : undefined;
  return rentDueDate(rent.term, lease as LeaseType, beginDate);
}

export async function findTenantRents(
  realmId: string,
  tenantId: string | null | undefined,
  term?: number
): Promise<LeanTenant[]> {
  const $and: Record<string, unknown>[] = [{ realmId }];
  if (tenantId) {
    $and.push({ _id: tenantId });
  }
  if (term !== undefined) {
    $and.push({ 'rents.term': term });
  }

  const dbTenants = await Collections.Tenant.find({ $and })
    .populate('leaseId')
    .sort({ name: 1 })
    .lean();

  return dbTenants.map((tenant) => {
    const t = tenant as unknown as LeanTenant;
    t._id = String(t._id);
    if (term !== undefined) {
      t.rents = t.rents.filter((rent) => rent.term === term);
    }
    return t;
  });
}

export const MAX_PERIOD_DAYS = 366;

export function parsePeriod(
  query: { from?: unknown; to?: unknown },
  maxDays: number
): { start: Moment; end: Moment } {
  const start = moment(String(query.from), 'YYYY-MM-DD', true);
  const end = moment(String(query.to), 'YYYY-MM-DD', true).endOf('day');
  if (!start.isValid() || !end.isValid()) {
    throw new ServiceError('from and to must be YYYY-MM-DD', 422);
  }
  if (start.isAfter(end) || end.diff(start, 'days') > maxDays) {
    throw new ServiceError(
      `from must be before to, at most ${maxDays} days apart`,
      422
    );
  }
  return { start, end };
}

export function rentsByBar(
  dueRents: DueRent[],
  start: Moment,
  end: Moment,
  unit: PeriodUnit
): { period: string; end: Moment; dueRents: DueRent[] }[] {
  const bars: { from: Moment; to: Moment; dueRents: DueRent[] }[] = [];
  for (
    const from = start.clone().startOf('day');
    from.isSameOrBefore(end);
    from.add(1, unit)
  ) {
    const to = from.clone().add(1, unit);
    bars.push({ from: from.clone(), to, dueRents: [] });
  }
  for (const dueRent of dueRents) {
    const bar = bars.find(
      ({ from, to }) =>
        !moment(dueRent.dueDate).isBefore(from) &&
        moment(dueRent.dueDate).isBefore(to)
    );
    bar?.dueRents.push(dueRent);
  }
  return bars.map(({ from, to, dueRents }) => ({
    period: from.format('YYYY-MM-DD'),
    end: to.clone().subtract(1, 'ms'),
    dueRents
  }));
}

export async function findRentsDue(
  realmId: string,
  start: Moment,
  end: Moment
): Promise<DueRent[]> {
  const startTerm = toTerm(
    start.clone().startOf('day').subtract(OLDEST_DUE_TERM_YEARS, 'years')
  );
  const endTerm = toTerm(end);

  const dbTenants = await Collections.Tenant.find({
    realmId,
    rents: { $elemMatch: { term: { $gte: startTerm, $lte: endTerm } } }
  })
    .populate('leaseId')
    .sort({ name: 1 })
    .lean();

  const dueRents: DueRent[] = [];
  for (const tenant of dbTenants) {
    const occupant = tenant as unknown as LeanTenant;
    occupant._id = String(occupant._id);
    for (const rent of occupant.rents) {
      if (rent.term < startTerm || rent.term > endTerm) continue;
      const dueDate =
        rentDueDateOf(rent, occupant) ??
        moment(String(rent.term), 'YYYYMMDDHH').toDate();
      if (moment(dueDate).isBetween(start, end, undefined, '[]')) {
        dueRents.push({ occupant, rent, dueDate });
      }
    }
  }
  return dueRents;
}

export function latestRentByTenant(dueRents: DueRent[]): Map<string, DueRent> {
  const latest = new Map<string, DueRent>();
  for (const dueRent of dueRents) {
    const current = latest.get(dueRent.occupant._id);
    if (!current || dueRent.rent.term > current.rent.term) {
      latest.set(dueRent.occupant._id, dueRent);
    }
  }
  return latest;
}

export const newBalance = (rent: Rent) =>
  rent.total.payment - rent.total.grandTotal;

function leaseRunsInMonthOf(occupant: TenantType, date: Moment): boolean {
  const leaseEnd = occupant.terminationDate || occupant.endDate;
  if (!leaseEnd) return true;
  return !moment(leaseEnd, DateFormat.DATE_FORMAT).isBefore(
    date.clone().startOf('month')
  );
}

export function rentsOverview(
  dueRents: DueRent[],
  periodEnd?: Moment
): API.Landlord.Rent.RentsOverview {
  const overview: API.Landlord.Rent.RentsOverview = {
    countAll: dueRents.length,
    countPaid: 0,
    countPartiallyPaid: 0,
    countNotPaid: 0,
    countCredit: 0,
    totalToPay: 0,
    totalPaid: 0,
    totalNotPaid: 0,
    totalCredit: 0
  };

  for (const { rent } of dueRents) {
    overview.totalPaid += rent.total.payment || 0;
  }

  const tenantRents = periodEnd
    ? dueRents.filter(({ occupant }) => leaseRunsInMonthOf(occupant, periodEnd))
    : dueRents;
  const paidByTenant = new Map<string, number>();
  for (const { occupant, rent } of tenantRents) {
    paidByTenant.set(
      occupant._id,
      (paidByTenant.get(occupant._id) ?? 0) + (rent.total.payment || 0)
    );
  }

  for (const [tenantId, { rent }] of latestRentByTenant(tenantRents)) {
    const balance = newBalance(rent);
    const left = Math.max(0, -balance);
    overview.totalNotPaid += left;
    if (balance > 0) {
      overview.countCredit++;
      overview.totalCredit += balance;
    }
    if (rent.total.grandTotal <= 0 || !left) {
      overview.countPaid++;
    } else if ((paidByTenant.get(tenantId) ?? 0) > 0) {
      overview.countPartiallyPaid++;
    } else {
      overview.countNotPaid++;
    }
  }
  overview.totalToPay = overview.totalPaid + overview.totalNotPaid;
  return overview;
}

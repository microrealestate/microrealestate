import moment, { type Moment } from 'moment';
import {
  DEFAULT_RENT_DUE,
  DUE_MONTH_COUNTS,
  type DueDay,
  LAST_DAY_OF_MONTH,
  type LeaseType,
  type RentFrequency,
  type RentPaymentTiming
} from '../entities/lease';

export function rentFrequencyOf(
  lease?: Pick<LeaseType, 'timeRange'> | null
): RentFrequency {
  return lease?.timeRange || 'months';
}

export function paymentTimingOf(
  lease?: Pick<LeaseType, 'paymentTiming'> | null
): RentPaymentTiming {
  return lease?.paymentTiming || 'advance';
}

export type DueDateLease = Pick<
  LeaseType,
  'timeRange' | 'dueDay' | 'dueMonth' | 'avoidWeekend' | 'paymentTiming'
>;

function dayOfMonth(date: Moment, day: DueDay): Moment {
  const month = date.clone().startOf('day');
  return day === LAST_DAY_OF_MONTH
    ? month.endOf('month').startOf('day')
    : month.date(Math.min(day, month.daysInMonth()));
}

export function weekendToWeekday(date: Moment): Moment {
  const weekday = date.isoWeekday();
  const step = weekday === 6 ? -1 : weekday === 7 ? 1 : 0;
  if (!step) return date.clone();
  const shifted = date.clone().add(step, 'day');
  return shifted.isSame(date, 'month')
    ? shifted
    : date.clone().add(-2 * step, 'day');
}

export function rentDueRule(
  lease?: DueDateLease | null
): { dueDay: DueDay; dueMonth?: number } | undefined {
  if (lease?.dueDay) {
    return { dueDay: lease.dueDay, dueMonth: lease.dueMonth ?? undefined };
  }
  return DEFAULT_RENT_DUE[rentFrequencyOf(lease)];
}

function leaseDueDate(
  start: Moment,
  frequency: RentFrequency,
  lease: DueDateLease
): Moment | undefined {
  const due = rentDueRule(lease);
  if (!due) return undefined;
  const { dueDay, dueMonth } = due;
  switch (frequency) {
    case 'weeks': {
      if (typeof dueDay !== 'number') return undefined;
      const day = start.clone().startOf('day');
      return day.isoWeekday(dueDay < day.isoWeekday() ? dueDay + 7 : dueDay);
    }
    case 'months':
      return dayOfMonth(start, dueDay);
    case 'quarters':
      return dayOfMonth(
        start
          .clone()
          .startOf('quarter')
          .add((dueMonth ?? 1) - 1, 'months'),
        dueDay
      );
    case 'years': {
      if (!dueMonth) return dayOfMonth(start, dueDay);
      const date = dayOfMonth(start.clone().month(dueMonth - 1), dueDay);
      return date.isBefore(start, 'day')
        ? dayOfMonth(date.add(1, 'year'), dueDay)
        : date;
    }
    default:
      return undefined;
  }
}

const DAYS_IN_EVERY_MONTH = 28;
const NON_LEAP_YEAR = 2001;

const range = (count: number) =>
  Array.from({ length: count }, (_, index) => index + 1);

export function dueDayChoices(
  frequency: RentFrequency | undefined,
  dueMonth?: number
): DueDay[] {
  switch (frequency) {
    case 'weeks':
      return range(7);
    case 'months':
    case 'quarters':
      return [...range(DAYS_IN_EVERY_MONTH), LAST_DAY_OF_MONTH];
    case 'years': {
      const days = dueMonth
        ? moment({ year: NON_LEAP_YEAR, month: dueMonth - 1 }).daysInMonth() - 1
        : DAYS_IN_EVERY_MONTH;
      return [...range(days), LAST_DAY_OF_MONTH];
    }
    default:
      return [];
  }
}

export function isValidDue(lease: {
  timeRange?: RentFrequency;
  dueDay?: DueDay | null;
  dueMonth?: number | null;
}): boolean {
  const frequency = rentFrequencyOf(lease);
  const { dueDay, dueMonth } = lease;
  const months = DUE_MONTH_COUNTS[frequency];
  if (
    dueMonth != null &&
    months &&
    !(Number.isInteger(dueMonth) && dueMonth >= 1 && dueMonth <= months)
  ) {
    return false;
  }
  const choices = dueDayChoices(frequency, dueMonth ?? undefined);
  return dueDay == null || !choices.length || choices.includes(dueDay);
}

export function rentDueDate(
  term: number,
  lease?: DueDateLease | null,
  beginDate?: Date
): Date {
  const frequency = rentFrequencyOf(lease);
  const start = moment(String(term), 'YYYYMMDDHH');
  if (paymentTimingOf(lease) === 'arrears') start.add(1, frequency);

  const ruled = leaseDueDate(start, frequency, lease ?? {});
  let dueDate = ruled ?? start;
  if (ruled && frequency !== 'weeks' && lease?.avoidWeekend !== false) {
    dueDate = weekendToWeekday(ruled);
  }
  const begin = beginDate && moment(beginDate);
  if (begin?.isValid() && dueDate.isBefore(begin)) dueDate = begin;
  return dueDate.toDate();
}

export function rentTermToCollect(
  lease: Pick<LeaseType, 'timeRange' | 'paymentTiming'> | null | undefined,
  at: Date
): number {
  const frequency = rentFrequencyOf(lease);
  const date = moment(at);
  if (paymentTimingOf(lease) === 'arrears') date.subtract(1, frequency);
  return Number(date.startOf(frequency).format('YYYYMMDDHH'));
}

export function isRentLate(
  term: number,
  lease: DueDateLease | null | undefined,
  beginDate: Date | undefined,
  today: Date
): boolean {
  return moment(today).isAfter(rentDueDate(term, lease, beginDate), 'day');
}

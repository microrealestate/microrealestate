export type LeaseStatus = 'active' | 'ended' | 'terminated';

export const RENT_FREQUENCIES = [
  'hours',
  'days',
  'weeks',
  'months',
  'quarters',
  'years'
] as const;
export type RentFrequency = (typeof RENT_FREQUENCIES)[number];

export const RENT_FREQUENCY_LABELS: Readonly<
  Partial<Record<RentFrequency, string>>
> = {
  days: 'Daily',
  weeks: 'Weekly',
  months: 'Monthly',
  quarters: 'Quarterly',
  years: 'Yearly'
};

export const RENT_PAYMENT_TIMINGS = ['advance', 'arrears'] as const;
export type RentPaymentTiming = (typeof RENT_PAYMENT_TIMINGS)[number];

export const RENT_PAYMENT_TIMING_LABELS: Readonly<
  Record<RentPaymentTiming, string>
> = {
  advance: 'In advance',
  arrears: 'In arrears'
};

export const LAST_DAY_OF_MONTH = 'last' as const;
export type DueDay = number | typeof LAST_DAY_OF_MONTH;

export const DEFAULT_RENT_DUE: Readonly<
  Partial<Record<RentFrequency, { dueDay: DueDay; dueMonth?: number }>>
> = {
  weeks: { dueDay: 1 },
  months: { dueDay: 10 },
  quarters: { dueDay: 10, dueMonth: 1 },
  years: { dueDay: 10 }
};

export const DUE_MONTH_COUNTS: Readonly<
  Partial<Record<RentFrequency, number>>
> = {
  quarters: 3,
  years: 12
};

export interface LeaseType<Realm = string> {
  _id: string;
  realmId: Realm;
  name: string;
  description?: string;
  numberOfTerms?: number;
  timeRange?: RentFrequency;
  dueDay?: DueDay;
  dueMonth?: number;
  avoidWeekend?: boolean;
  paymentTiming?: RentPaymentTiming;
  active: boolean;
  autoRenew?: boolean;
  stepperMode?: boolean;
}

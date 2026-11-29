export const PERIOD_UNITS = ['weeks', 'months', 'quarters', 'years'] as const;
export type PeriodUnit = (typeof PERIOD_UNITS)[number];

export const DEFAULT_PERIOD_UNIT: PeriodUnit = 'months';

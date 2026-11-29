import { PERIOD_UNITS, type PeriodUnit } from '../common/period';

export function isPeriodUnit(value: unknown): value is PeriodUnit {
  return PERIOD_UNITS.includes(value as PeriodUnit);
}

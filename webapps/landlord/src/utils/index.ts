import type { PeriodUnit, RentFrequency } from '@microrealestate/shared';
import moment, { type Moment } from 'moment';
import type { useTranslations } from 'next-intl';

export function getPeriod(
  t: ReturnType<typeof useTranslations>,
  term: number | string,
  frequency: RentFrequency
) {
  const termMoment = moment(term, 'YYYYMMDDHH');
  switch (frequency) {
    case 'years':
      return termMoment.format('YYYY');
    case 'months':
      return t('{month} {year}', {
        month: termMoment.format('MMMM'),
        year: termMoment.format('YYYY')
      });
    case 'quarters':
      return t('Q{quarter} {year}', {
        quarter: termMoment.format('Q'),
        year: termMoment.format('YYYY')
      });
    case 'weeks': {
      const end = termMoment.clone().add(1, 'week').subtract(1, 'day');
      return t('{startMonth} {startDay} to {endMonth} {endDay}', {
        startMonth: termMoment.format('MMM'),
        startDay: termMoment.format('D'),
        endMonth: end.format('MMM'),
        endDay: end.format('D')
      });
    }
    case 'days':
      return termMoment.format('L');
    default:
      return '';
  }
}

export function periodUnitLabels(
  t: ReturnType<typeof useTranslations>
): Record<PeriodUnit, string> {
  return {
    weeks: t('Week'),
    months: t('Month'),
    quarters: t('Quarter'),
    years: t('Year')
  };
}

export function rentsDueTitle(
  t: ReturnType<typeof useTranslations>,
  unit: PeriodUnit,
  period: { from: Moment; to: Moment }
) {
  if (unit === 'weeks') {
    return t('Rents due in week {week} ({from} - {to})', {
      week: period.from.format('w'),
      from: period.from.format('D MMM'),
      to: period.to.format('ll')
    });
  }
  return t('Rents due in {period}', {
    period: getPeriod(t, period.from.format('YYYYMMDDHH'), unit),
    unit
  });
}

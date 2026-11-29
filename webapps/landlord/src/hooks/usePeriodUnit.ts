import {
  DEFAULT_PERIOD_UNIT,
  isPeriodUnit,
  type PeriodUnit
} from '@microrealestate/shared';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/providers/StoreProvider';

export default function usePeriodUnit(): PeriodUnit {
  const store = useStore();
  const unitParam = useSearchParams().get('unit');
  if (isPeriodUnit(unitParam)) {
    return unitParam;
  }
  const organizationUnit = store.organization.selected?.periodUnit;
  return isPeriodUnit(organizationUnit)
    ? organizationUnit
    : DEFAULT_PERIOD_UNIT;
}

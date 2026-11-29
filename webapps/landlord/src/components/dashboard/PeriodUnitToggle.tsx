import {
  ToggleGroup,
  ToggleGroupItem
} from '@microrealestate/commonui/components/ui/toggle-group';
import {
  isPeriodUnit,
  PERIOD_UNITS,
  type PeriodUnit
} from '@microrealestate/shared';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { periodUnitLabels } from '@/utils';

export function PeriodUnitToggle({ unit }: { unit: PeriodUnit }) {
  const t = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const labels = periodUnitLabels(t);

  const handleChange = (value: string) => {
    if (!isPeriodUnit(value) || value === unit) {
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set('unit', value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <ToggleGroup
      type="single"
      value={unit}
      onValueChange={handleChange}
      aria-label={t('Period')}
      className="w-full gap-1 rounded-md bg-muted p-1 md:w-auto md:bg-transparent md:p-0"
    >
      {PERIOD_UNITS.map((value) => (
        <ToggleGroupItem
          key={value}
          value={value}
          className="h-8 flex-1 px-2 text-xs md:flex-none"
        >
          {labels[value]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

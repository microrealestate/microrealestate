import type { RentFrequency } from '@microrealestate/shared';
import moment, { type Moment } from 'moment';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { LuCalendar, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import 'react-day-picker/style.css';
import { useLocaleContext } from '../../providers/AppProvider';
import { cn } from '../../utils';
import { Button } from './button';
import { Calendar } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

type MomentUnit = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';

const TIME_RANGE_UNIT: Record<RentFrequency, MomentUnit> = {
  hours: 'hour',
  days: 'day',
  weeks: 'week',
  months: 'month',
  quarters: 'quarter',
  years: 'year'
};

const TIME_RANGE_FORMAT: Record<
  Exclude<RentFrequency, 'weeks' | 'quarters'>,
  string
> = {
  hours: 'LLL',
  days: 'LL',
  months: 'MMM YYYY',
  years: 'YYYY'
};

export function bucketBounds(
  date: Moment,
  timeRange: RentFrequency
): { from: Moment; to: Moment } {
  const unit = TIME_RANGE_UNIT[timeRange];
  return {
    from: date.clone().startOf(unit),
    to: date.clone().endOf(unit)
  };
}

type Range = { from: Moment; to: Moment };

export type PeriodUnitOption = { value: RentFrequency; label: string };

interface PeriodRangePickerProps {
  timeRange: RentFrequency;
  from: Moment | null;
  onChange: (range: Range | null) => void;
  className?: string;
  clearable?: boolean;
  units?: PeriodUnitOption[];
  onUnitChange?: (unit: RentFrequency, range: Range) => void;
}

interface MonthGridProps {
  bucket: Moment;
  selected: boolean;
  onSelect: (date: Moment) => void;
  quarters?: boolean;
}

function MonthGrid({
  bucket,
  selected,
  onSelect,
  quarters = false
}: MonthGridProps) {
  const t = useTranslations('common');
  const [viewYear, setViewYear] = useState(bucket.year());

  useEffect(() => {
    setViewYear(bucket.year());
  }, [bucket]);

  const cells = useMemo(
    () =>
      quarters
        ? Array.from({ length: 4 }, (_, i) => ({
            label: t('Q{quarter} {year}', {
              quarter: String(i + 1),
              year: String(viewYear)
            }),
            month: i * 3
          }))
        : Array.from({ length: 12 }, (_, i) => ({
            label: moment().month(i).format('MMM'),
            month: i
          })),
    [quarters, viewYear, t]
  );
  const bucketMonth = quarters ? (bucket.quarter() - 1) * 3 : bucket.month();

  return (
    <div className="p-3 w-64">
      <div className="flex items-center justify-between mb-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setViewYear((y) => y - 1)}
          aria-label={t('Previous')}
        >
          <LuChevronLeft className="size-4" />
        </Button>
        <span className="text-sm font-medium">{viewYear}</span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setViewYear((y) => y + 1)}
          aria-label={t('Next')}
        >
          <LuChevronRight className="size-4" />
        </Button>
      </div>
      <div
        className={cn('grid gap-2', quarters ? 'grid-cols-2' : 'grid-cols-3')}
      >
        {cells.map(({ label, month }) => {
          const isSelected =
            selected && viewYear === bucket.year() && month === bucketMonth;
          return (
            <Button
              key={label}
              variant={isSelected ? 'default' : 'ghost'}
              size="sm"
              className="h-9 text-sm"
              onClick={() =>
                onSelect(moment().year(viewYear).month(month).date(1))
              }
            >
              {label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

interface YearGridProps {
  bucket: Moment;
  selected: boolean;
  onSelect: (date: Moment) => void;
}

const YEARS_PER_PAGE = 12;

function YearGrid({ bucket, selected, onSelect }: YearGridProps) {
  const t = useTranslations('common');
  const [decadeStart, setDecadeStart] = useState(
    Math.floor(bucket.year() / YEARS_PER_PAGE) * YEARS_PER_PAGE
  );

  useEffect(() => {
    setDecadeStart(Math.floor(bucket.year() / YEARS_PER_PAGE) * YEARS_PER_PAGE);
  }, [bucket]);

  const years = useMemo(
    () => Array.from({ length: YEARS_PER_PAGE }, (_, i) => decadeStart + i),
    [decadeStart]
  );

  return (
    <div className="p-3 w-64">
      <div className="flex items-center justify-between mb-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setDecadeStart((d) => d - YEARS_PER_PAGE)}
          aria-label={t('Previous')}
        >
          <LuChevronLeft className="size-4" />
        </Button>
        <span className="text-sm font-medium">
          {decadeStart} - {decadeStart + YEARS_PER_PAGE - 1}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => setDecadeStart((d) => d + YEARS_PER_PAGE)}
          aria-label={t('Next')}
        >
          <LuChevronRight className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {years.map((year) => {
          const isSelected = selected && year === bucket.year();
          return (
            <Button
              key={year}
              variant={isSelected ? 'default' : 'ghost'}
              size="sm"
              className="h-9 text-sm"
              onClick={() => onSelect(moment().year(year).month(0).date(1))}
            >
              {year}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function PeriodRangePicker({
  timeRange,
  from,
  onChange,
  className,
  clearable = true,
  units,
  onUnitChange
}: PeriodRangePickerProps) {
  const t = useTranslations('common');
  const nextLocale = useLocale();
  const { dateFnsLocale } = useLocaleContext();
  const [open, setOpen] = useState(false);

  const unit = TIME_RANGE_UNIT[timeRange];

  const bucket = useMemo(() => (from ? from.clone() : moment()), [from]);

  const periodLabel = () => {
    if (timeRange === 'weeks') {
      const { from: start, to: end } = bucketBounds(bucket, 'weeks');
      return t('{startMonth} {startDay} to {endMonth} {endDay}', {
        startMonth: start.format('MMM'),
        startDay: start.format('D'),
        endMonth: end.format('MMM'),
        endDay: end.format('D')
      });
    }
    if (timeRange === 'quarters') {
      return t('Q{quarter} {year}', {
        quarter: bucket.format('Q'),
        year: bucket.format('YYYY')
      });
    }
    return bucket.format(TIME_RANGE_FORMAT[timeRange]);
  };
  const label = from ? periodLabel() : t('All time');

  const handleUnitChange = (value: string) => {
    const next = units?.find((option) => option.value === value)?.value;
    if (!next || next === timeRange) return;
    const today = moment();
    let anchor = today;
    if (from) {
      const shown = bucketBounds(from, timeRange);
      if (!today.isBetween(shown.from, shown.to, undefined, '[]')) {
        anchor = shown.from;
      }
    }
    onUnitChange?.(next, bucketBounds(anchor, next));
  };

  const shift = (delta: number) => {
    if (!from) {
      onChange(bucketBounds(moment(), timeRange));
      return;
    }
    const next = bucket.clone().add(delta, unit);
    onChange(bucketBounds(next, timeRange));
  };

  const handleCalendarSelect = (date: Date | undefined) => {
    if (!date) return;
    onChange(bucketBounds(moment(date), timeRange));
    setOpen(false);
  };

  const handleGridSelect = (date: Moment) => {
    onChange(bucketBounds(date, timeRange));
    setOpen(false);
  };

  const handleClear = () => {
    onChange(null);
    setOpen(false);
  };

  const renderPopoverBody = () => {
    if (timeRange === 'months' || timeRange === 'quarters') {
      return (
        <MonthGrid
          bucket={bucket}
          selected={!!from}
          onSelect={handleGridSelect}
          quarters={timeRange === 'quarters'}
        />
      );
    }
    if (timeRange === 'years') {
      return (
        <YearGrid
          bucket={bucket}
          selected={!!from}
          onSelect={handleGridSelect}
        />
      );
    }
    return (
      <Calendar
        mode="single"
        defaultMonth={bucket.toDate()}
        selected={from ? bucket.toDate() : undefined}
        onSelect={handleCalendarSelect}
        captionLayout="dropdown"
        locale={dateFnsLocale}
        formatters={{
          formatMonthDropdown: (month) =>
            month.toLocaleString(nextLocale, { month: 'short' })
        }}
      />
    );
  };

  return (
    <div
      className={cn(
        'flex items-center rounded-md border-dotted border-2 bg-secondary text-secondary-foreground h-10 px-1 text-sm',
        className
      )}
    >
      {from ? (
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={() => shift(-1)}
          aria-label={t('Previous')}
        >
          <LuChevronLeft />
        </Button>
      ) : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className={cn(
              'flex items-center px-1 h-7 gap-1 font-medium text-sm leading-none',
              from ? 'uppercase' : ''
            )}
          >
            <LuCalendar />
            <span className="pt-0.5">{label}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          {units?.length ? (
            <ToggleGroup
              type="single"
              value={timeRange}
              onValueChange={handleUnitChange}
              className="gap-1 border-b p-2"
            >
              {units.map(({ value, label: optionLabel }) => (
                <ToggleGroupItem
                  key={value}
                  value={value}
                  className="h-8 px-2 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  {optionLabel}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : null}
          {renderPopoverBody()}
          {clearable && from ? (
            <div className="flex justify-end border-t p-2">
              <Button variant="ghost" size="sm" onClick={handleClear}>
                {t('Clear')}
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {from ? (
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={() => shift(1)}
          aria-label={t('Next')}
        >
          <LuChevronRight />
        </Button>
      ) : null}
    </div>
  );
}

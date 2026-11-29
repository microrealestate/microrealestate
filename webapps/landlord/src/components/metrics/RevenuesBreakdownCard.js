import { ChartContainer } from '@microrealestate/commonui/components/ui/chart';
import { bucketBounds } from '@microrealestate/commonui/components/ui/PeriodRangePicker';
import { useFormatNumber } from '@microrealestate/commonui/providers/CurrencyProvider';
import { cn } from '@microrealestate/commonui/utils';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LuBanknote } from 'react-icons/lu';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceArea,
  ReferenceLine,
  XAxis,
  YAxis
} from 'recharts';
import { useMediaQuery } from 'usehooks-ts';
import { useRouter } from '@/i18n/navigation';
import { fetchRevenuesBreakdown, QueryKeys } from '@/utils/restcalls';
import { DashboardCard } from '../dashboard/DashboardCard';

let measureContext;

function estimateTextWidth(text, fontSize) {
  if (typeof document === 'undefined') {
    return text.length * fontSize * 0.62;
  }
  measureContext ??= document.createElement('canvas').getContext('2d');
  measureContext.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
  return measureContext.measureText(text).width;
}

const LABEL_GAP = 4;

const TICK_OFFSET = 8;

const VERTICAL_MARGIN = 5;

const renderAmountLabel =
  ({ side, fontSize, formatNumber }) =>
  ({ viewBox, value }) => {
    if (!value || (side === 'paid' ? value <= 0 : value >= 0)) {
      return null;
    }
    const barLeft = Math.min(viewBox.x, viewBox.x + viewBox.width);
    const barRight = Math.max(viewBox.x, viewBox.x + viewBox.width);
    return (
      <text
        x={side === 'paid' ? barRight + LABEL_GAP : barLeft - LABEL_GAP}
        y={viewBox.y + viewBox.height / 2}
        dominantBaseline="central"
        textAnchor={side === 'paid' ? 'start' : 'end'}
        fontSize={fontSize}
        className="tracking-tight tabular-nums"
        fill="var(--foreground)"
      >
        {formatNumber(Math.abs(value))}
      </text>
    );
  };

const YEARS_SHOWN = 5;

function chartWindow(unit) {
  const now = moment();
  if (unit === 'weeks') {
    return {
      from: bucketBounds(now.clone().startOf('year'), 'weeks').from,
      to: bucketBounds(now.clone().endOf('year'), 'weeks').to
    };
  }
  if (unit === 'years') {
    return {
      from: now
        .clone()
        .subtract(YEARS_SHOWN - 1, 'years')
        .startOf('year'),
      to: now.clone().endOf('year')
    };
  }
  return bucketBounds(now, 'years');
}

/**
 * The rents due in each period of `unit`, over the window of `chartWindow`
 * @param {{ unit: import('@microrealestate/shared').PeriodUnit }} props
 */
function revenuesBreakdownCard({ unit }) {
  const router = useRouter();
  const t = useTranslations('common');
  const formatNumber = useFormatNumber();
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const chartPeriod = chartWindow(unit);
  const from = chartPeriod.from.format('YYYY-MM-DD');
  const to = chartPeriod.to.format('YYYY-MM-DD');

  const {
    data: rawData,
    isLoading,
    error,
    isPlaceholderData
  } = useQuery({
    queryKey: [QueryKeys.REVENUES_BREAKDOWN, unit, from],
    queryFn: async () => ({
      unit,
      bars: await fetchRevenuesBreakdown({ from, to, unit })
    }),
    refetchOnMount: 'always',
    retry: 3,
    placeholderData: keepPreviousData
  });

  const shownUnit = rawData?.unit ?? unit;

  const data = useMemo(() => {
    const now = moment();
    return rawData?.bars.map((revenues) => {
      const start = moment(revenues.period, 'YYYY-MM-DD');
      let name = start.format('YYYY');
      let day = null;
      if (rawData.unit === 'weeks') {
        name = t('W{week}', { week: start.format('w') });
        day = start.format('D MMM');
      } else if (rawData.unit === 'months') {
        name = start.format('MMM');
      } else if (rawData.unit === 'quarters') {
        name = t('Q{quarter} {year}', {
          quarter: start.format('Q'),
          year: start.format('YYYY')
        });
      }
      return {
        ...revenues,
        name,
        day,
        current: now.isBetween(
          start,
          start.clone().add(1, rawData.unit),
          undefined,
          '[)'
        ),
        past: !start.clone().add(1, rawData.unit).isAfter(now),
        notPaid: start.isAfter(now) ? 0 : revenues.notPaid
      };
    });
  }, [rawData, t]);

  const labelFontSize = isDesktop ? 12 : 9;
  const barSize = isDesktop ? 18 : 12;
  const dayFontSize = isDesktop ? 10 : 8;
  const yAxisWidth = Math.max(
    isDesktop ? 60 : 30,
    ...(data ?? []).map(
      ({ name, day }) =>
        Math.max(
          estimateTextWidth(name, labelFontSize),
          day ? estimateTextWidth(day, dayFontSize) : 0
        ) +
        TICK_OFFSET +
        2 * LABEL_GAP
    )
  );
  const xAxisPadding = isDesktop ? 16 : 8;
  const rowHeight = barSize + (isDesktop ? 14 : 10);
  const chartHeight = (data?.length || 12) * rowHeight + 2 * VERTICAL_MARGIN;

  const scrollRef = useRef(null);
  useEffect(() => {
    const box = scrollRef.current;
    const index = data?.findIndex(({ current }) => current) ?? -1;
    if (!box || index < 0) {
      return;
    }
    box.scrollTop =
      VERTICAL_MARGIN + index * rowHeight - (box.clientHeight - rowHeight) / 2;
  }, [data, rowHeight]);

  const [chartElement, setChartElement] = useState(null);
  const [chartWidth, setChartWidth] = useState(0);
  useEffect(() => {
    if (!chartElement) {
      return;
    }
    const resizeObserver = new ResizeObserver(([entry]) =>
      setChartWidth(entry.contentRect.width)
    );
    resizeObserver.observe(chartElement);
    return () => resizeObserver.disconnect();
  }, [chartElement]);
  const xDomain = useMemo(() => {
    const paid = (data ?? []).map(({ paid }) => Math.max(paid ?? 0, 0));
    const unpaid = (data ?? []).map(({ notPaid }) =>
      Math.max(-(notPaid ?? 0), 0)
    );
    const maxPaid = Math.max(0, ...paid);
    const maxUnpaid = Math.max(0, ...unpaid);
    const plotWidth = chartWidth - LABEL_GAP - yAxisWidth - 2 * xAxisPadding;
    if (plotWidth <= 0 || maxPaid + maxUnpaid === 0) {
      return ['dataMin', 'dataMax'];
    }

    const labelShares = (values) =>
      values
        .filter((value) => value > 0)
        .map((value) => [
          value,
          Math.min(
            (LABEL_GAP +
              estimateTextWidth(formatNumber(value), labelFontSize)) /
              plotWidth,
            0.45
          )
        ]);
    const paidShares = labelShares(paid);
    const unpaidShares = labelShares(unpaid);
    const sideEnd = (shares, span) =>
      shares.reduce(
        (end, [value, share]) => Math.max(end, value + share * span),
        0
      );
    let left = maxUnpaid;
    let right = maxPaid;
    for (let i = 0; i < 50; i++) {
      const span = left + right;
      left = sideEnd(unpaidShares, span);
      right = sideEnd(paidShares, span);
    }
    return [-left, right];
  }, [data, chartWidth, yAxisWidth, xAxisPadding, formatNumber, labelFontSize]);

  const handleClick = (dataKey) => (data) => {
    const statuses = dataKey === 'paid' ? 'partiallypaid,paid' : 'notpaid';
    const bar = bucketBounds(moment(data.period, 'YYYY-MM-DD'), shownUnit);
    router.push(
      `/rents?unit=${shownUnit}&from=${bar.from.format('YYYY-MM-DD')}&to=${bar.to.format('YYYY-MM-DD')}&filter.statuses=${statuses}`
    );
  };

  let title;
  if (unit === 'years') {
    title = t('Rents due from {from} to {to}', {
      from: chartPeriod.from.format('YYYY'),
      to: chartPeriod.to.format('YYYY')
    });
  } else {
    title = t('Rents due in {period}', {
      period: chartPeriod.from.format('YYYY'),
      unit: 'years'
    });
  }
  const descriptions = {
    weeks: t('Rents by week'),
    months: t('Rents by month'),
    quarters: t('Rents by quarter'),
    years: t('Rents by year')
  };

  return (
    <DashboardCard
      Icon={LuBanknote}
      title={title}
      description={descriptions[shownUnit]}
      loading={isLoading}
      renderContent={() => {
        if (error) {
          return '-';
        }
        const chart = (
          <ChartContainer
            ref={setChartElement}
            config={{
              paid: {},
              notPaid: {}
            }}
            className="w-full [&_.recharts-bar-rectangle:hover]:opacity-80"
            style={{ height: chartHeight }}
          >
            <BarChart
              data={data}
              layout="vertical"
              stackOffset="sign"
              margin={{
                top: VERTICAL_MARGIN,
                right: 0,
                bottom: VERTICAL_MARGIN,
                left: LABEL_GAP
              }}
            >
              <XAxis
                type="number"
                hide={true}
                domain={xDomain}
                padding={{ left: xAxisPadding, right: xAxisPadding }}
              />
              <YAxis
                dataKey="period"
                hide={false}
                axisLine={false}
                tickLine={false}
                type="category"
                width={yAxisWidth}
                tick={({ x, y, payload }) => {
                  const bar = data?.find(
                    ({ period }) => period === payload.value
                  );
                  if (!bar) {
                    return null;
                  }
                  return (
                    <text
                      x={x - LABEL_GAP}
                      y={y}
                      textAnchor="end"
                      dominantBaseline="central"
                      className={cn(
                        'text-[9px] md:text-xs',
                        bar.current && 'font-medium'
                      )}
                      fill={
                        bar.current
                          ? 'var(--foreground)'
                          : 'var(--muted-foreground)'
                      }
                    >
                      {bar.day ? (
                        <>
                          <tspan x={x - LABEL_GAP} dy="-0.55em">
                            {bar.name}
                          </tspan>
                          <tspan
                            x={x - LABEL_GAP}
                            dy="1.15em"
                            className="text-[8px] md:text-[10px]"
                          >
                            {bar.day}
                          </tspan>
                        </>
                      ) : (
                        bar.name
                      )}
                    </text>
                  );
                }}
              />
              {data
                ?.filter((_, index) => index % 2 === 0)
                .map(({ period }) => (
                  <ReferenceArea
                    key={period}
                    y1={period}
                    y2={period}
                    shape={({ y, height }) => (
                      <rect
                        x={0}
                        y={y}
                        width={chartWidth}
                        height={height}
                        fill="var(--background)"
                      />
                    )}
                  />
                ))}
              <Bar
                dataKey="notPaid"
                stackId="stack"
                radius={[0, 6, 6, 0]}
                barSize={barSize}
                stroke="var(--border)"
                strokeWidth={1}
                onClick={handleClick('notPaid')}
              >
                {data?.map(({ period, past }) => (
                  <Cell
                    key={period}
                    fill={past ? 'var(--chart-warning)' : 'var(--foreground)'}
                    fillOpacity={past ? 1 : 0.2}
                  />
                ))}
                <LabelList
                  content={renderAmountLabel({
                    side: 'notPaid',
                    fontSize: labelFontSize,
                    formatNumber
                  })}
                />
              </Bar>
              <Bar
                dataKey="paid"
                fill="var(--chart-success)"
                stackId="stack"
                radius={[0, 6, 6, 0]}
                barSize={barSize}
                stroke="var(--border)"
                strokeWidth={1}
                onClick={handleClick('paid')}
              >
                <LabelList
                  content={renderAmountLabel({
                    side: 'paid',
                    fontSize: labelFontSize,
                    formatNumber
                  })}
                />
              </Bar>
              <ReferenceLine x={0} stroke="var(--border)" />
            </BarChart>
          </ChartContainer>
        );
        return (
          <div className="flex flex-col gap-2">
            <div className="flex justify-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="size-2 bg-foreground/20" />
                <span>{t('Left to collect')}</span>
              </div>
              {data?.some(({ past, notPaid }) => past && notPaid) ? (
                <div className="flex items-center gap-2">
                  <div className="size-2 bg-(--chart-warning)" />
                  <span>{t('Late rent')}</span>
                </div>
              ) : null}
              <div className="flex items-center gap-2">
                <div className="size-2 bg-(--chart-success)" />
                <span>{t('Rent collected')}</span>
              </div>
            </div>
            {shownUnit === 'weeks' ? (
              <div ref={scrollRef} className="max-h-96 overflow-y-auto">
                {chart}
              </div>
            ) : (
              chart
            )}
          </div>
        );
      }}
      className={cn(
        'min-w-0',
        isPlaceholderData && 'pointer-events-none opacity-60'
      )}
      contentClassName="px-2 md:px-6"
    />
  );
}

export default observer(revenuesBreakdownCard);

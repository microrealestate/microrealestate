import { bucketBounds } from '@microrealestate/commonui/components/ui/PeriodRangePicker';
import { cn } from '@microrealestate/commonui/utils';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { LuBanknote } from 'react-icons/lu';
import { useRouter } from '@/i18n/navigation';
import { fetchRevenues, QueryKeys } from '../../utils/restcalls';
import { DashboardCard, DashboardCardEmpty } from '../dashboard/DashboardCard';
import NumberFormat from '../NumberFormat';

/**
 * The rent collected and left to collect on the rents due in the current
 * period of `unit`
 * @param {{ unit: import('@microrealestate/shared').PeriodUnit }} props
 */
function MonthRevenuesCard({ unit }) {
  const t = useTranslations('common');
  const router = useRouter();
  const { from, to } = bucketBounds(moment(), unit);
  const fromIso = from.format('YYYY-MM-DD');
  const toIso = to.format('YYYY-MM-DD');

  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: [QueryKeys.REVENUES, unit, fromIso],
    queryFn: () => fetchRevenues({ from: fromIso, to: toIso }),
    refetchOnMount: 'always',
    retry: 3,
    placeholderData: keepPreviousData
  });

  const paid = data?.paid ?? 0;
  const notPaid = data?.notPaid ?? 0;
  const total = paid + notPaid;
  const ratio = total ? paid / total : 0;

  const goToRents = (statuses) => () =>
    router.push(
      `/rents?unit=${unit}&from=${fromIso}&to=${toIso}&filter.statuses=${statuses}`
    );
  const goToPaid = goToRents('partiallypaid,paid');
  const goToNotPaid = goToRents('notpaid');

  const counts = [
    {
      key: 'paid',
      label: t('{count, plural, one {# paid} other {# paid}}', {
        count: data?.paidCount ?? 0
      }),
      count: data?.paidCount ?? 0,
      onClick: goToRents('paid')
    },
    {
      key: 'partiallyPaid',
      label: t(
        '{count, plural, one {# partially paid} other {# partially paid}}',
        { count: data?.partiallyPaidCount ?? 0 }
      ),
      count: data?.partiallyPaidCount ?? 0,
      onClick: goToRents('partiallypaid')
    },
    {
      key: 'notPaid',
      label: t('{count, plural, one {# unpaid} other {# unpaid}}', {
        count: data?.notPaidCount ?? 0
      }),
      count: data?.notPaidCount ?? 0,
      onClick: goToNotPaid
    }
  ].filter(({ count }) => count > 0);

  return (
    <DashboardCard
      className={cn(isPlaceholderData && 'pointer-events-none opacity-60')}
      Icon={LuBanknote}
      title={t('Rent collected')}
      description={
        counts.length ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {counts.map(({ key, label, onClick }) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={onClick}
                  className="hover:underline"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        ) : null
      }
      loading={isLoading}
      renderContent={() => {
        if (error) {
          return '-';
        }
        if (!total) {
          return <DashboardCardEmpty>{t('No rent due')}</DashboardCardEmpty>;
        }
        return (
          <div className="flex flex-col justify-center gap-4 size-full">
            <NumberFormat
              value={ratio}
              style="percent"
              minimumFractionDigits={0}
              showZero={true}
            />
            <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full">
              {paid > 0 ? (
                <button
                  type="button"
                  aria-label={t('Rent collected')}
                  onClick={goToPaid}
                  className="h-full min-w-2 bg-(--chart-success) hover:opacity-80"
                  style={{ width: `${ratio * 100}%` }}
                />
              ) : null}
              {notPaid > 0 ? (
                <button
                  type="button"
                  aria-label={t('Left to collect')}
                  onClick={goToNotPaid}
                  className="h-full min-w-2 bg-foreground/20 hover:opacity-80"
                  style={{ width: `${(1 - ratio) * 100}%` }}
                />
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              {[
                {
                  key: 'paid',
                  label: t('Rent collected'),
                  value: paid,
                  swatch: 'bg-(--chart-success)'
                },
                {
                  key: 'notPaid',
                  label: t('Left to collect'),
                  value: notPaid,
                  swatch: 'bg-foreground/20'
                }
              ].map(({ key, label, value, swatch }) => (
                <div
                  key={key}
                  className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm md:text-base font-normal"
                >
                  <span className={cn('size-2 shrink-0', swatch)} />
                  <span className="grow min-w-0">{label}</span>
                  <NumberFormat
                    value={value}
                    showZero={true}
                    className="ml-auto font-semibold"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }}
    />
  );
}

export default observer(MonthRevenuesCard);

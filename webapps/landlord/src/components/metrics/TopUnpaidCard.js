import { Button } from '@microrealestate/commonui/components/ui/button';
import { bucketBounds } from '@microrealestate/commonui/components/ui/PeriodRangePicker';
import { cn } from '@microrealestate/commonui/utils';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { LuTriangleAlert } from 'react-icons/lu';
import { useRouter } from '@/i18n/navigation';
import { useStore } from '@/providers/StoreProvider';
import { fetchTopUnpaid, QueryKeys } from '../../utils/restcalls';
import { DashboardCard, DashboardCardEmpty } from '../dashboard/DashboardCard';
import NumberFormat from '../NumberFormat';

/**
 * The tenants who owe the most on the rents due in the current period of
 * `unit`
 * @param {{ unit: import('@microrealestate/shared').PeriodUnit }} props
 */
function TopUnpaidCard({ unit }) {
  const t = useTranslations('common');
  const store = useStore();
  const router = useRouter();
  const bounds = bucketBounds(moment(), unit);
  const from = bounds.from.format('YYYY-MM-DD');
  const to = bounds.to.format('YYYY-MM-DD');

  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: [QueryKeys.TOP_UNPAID, unit, from],
    queryFn: () => fetchTopUnpaid({ from, to }),
    refetchOnMount: 'always',
    retry: 3,
    placeholderData: keepPreviousData
  });

  const handleClick = (tenant, rent) => () => {
    store.rent.setSelected(rent);
    router.push(
      `/rents?unit=${unit}&from=${from}&to=${to}&search=${tenant.name}`
    );
  };

  return (
    <DashboardCard
      className={cn(isPlaceholderData && 'pointer-events-none opacity-60')}
      Icon={LuTriangleAlert}
      title={t('Top 5 of not paid rents')}
      description={t('Tenants with the highest unpaid balance')}
      loading={isLoading}
      renderContent={() => {
        if (error) {
          return '-';
        }
        if (!data?.length) {
          return (
            <DashboardCardEmpty>
              {t('Every rent due is paid')}
            </DashboardCardEmpty>
          );
        }
        return (
          <div className="flex flex-col gap-2 min-h-24 md:min-h-48">
            {data.map(({ tenant, balance, rent }) => (
              <div
                key={tenant._id}
                className="flex items-center text-sm md:text-base"
              >
                <Button
                  variant="link"
                  onClick={handleClick(tenant, rent)}
                  className="justify-start grow p-0 m-0 whitespace-normal text-left"
                >
                  {tenant.name}
                </Button>
                <NumberFormat value={balance} className="font-semibold" abs />
              </div>
            ))}
          </div>
        );
      }}
    />
  );
}

export default observer(TopUnpaidCard);

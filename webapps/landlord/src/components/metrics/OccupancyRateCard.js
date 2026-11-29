import { useQuery } from '@tanstack/react-query';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { LuPercent } from 'react-icons/lu';
import { fetchOccupancyRate, QueryKeys } from '../../utils/restcalls';
import { DashboardCard } from '../dashboard/DashboardCard';
import NumberFormat from '../NumberFormat';

export default function OccupancyRateCard() {
  const t = useTranslations('common');
  const currentYear = moment().year();

  const { data, isLoading, error } = useQuery({
    queryKey: [QueryKeys.OCCUPANCY_RATE, currentYear],
    queryFn: () => fetchOccupancyRate(currentYear),
    refetchOnMount: 'always',
    retry: 3
  });

  return (
    <DashboardCard
      Icon={LuPercent}
      title={t('Occupancy rate')}
      description={t('Percentage of occupied properties')}
      loading={isLoading}
      renderContent={() => {
        if (error || !data) {
          return '-';
        }
        return (
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <NumberFormat
              value={data.rate}
              showZero={true}
              minimumFractionDigits={0}
              style="percent"
            />
            <dl className="flex gap-6 text-right">
              <div>
                <dt className="text-xs font-normal text-muted-foreground">
                  {t('Occupied')}
                </dt>
                <dd className="text-lg">{data.occupiedCount}</dd>
              </div>
              <div>
                <dt className="text-xs font-normal text-muted-foreground">
                  {t('Vacant')}
                </dt>
                <dd className="text-lg">
                  {data.propertyCount - data.occupiedCount}
                </dd>
              </div>
            </dl>
          </div>
        );
      }}
    />
  );
}

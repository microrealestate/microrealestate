'use client';

import { bucketBounds } from '@microrealestate/commonui/components/ui/PeriodRangePicker';
import { StickyHeader } from '@microrealestate/commonui/components/ui/StickyHeader';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { PeriodUnitToggle } from '@/components/dashboard/PeriodUnitToggle';
import useDashboardActions from '@/components/dashboard/useDashboardActions';
import ContractsNearRenewalCard from '@/components/metrics/ContractsNearRenewalCard';
import MonthRevenuesCard from '@/components/metrics/MonthRevenuesCard';
import OccupancyRateCard from '@/components/metrics/OccupancyRateCard';
import PropertyCountCard from '@/components/metrics/PropertyCountCard';
import RevenuesBreakdownCard from '@/components/metrics/RevenuesBreakdownCard';
import TenantCountCard from '@/components/metrics/TenantCountCard';
import TopUnpaidCard from '@/components/metrics/TopUnpaidCard';
import Page from '@/components/Page';
import PropertyThresholdAlert from '@/components/PropertyThresholdAlert';
import usePeriodUnit from '@/hooks/usePeriodUnit';
import { useStore } from '@/providers/StoreProvider';
import { rentsDueTitle } from '@/utils';

const DashboardContent = observer(function DashboardContent() {
  const t = useTranslations('common');
  const store = useStore();
  const { actions, dialogs } = useDashboardActions();
  const unit = usePeriodUnit();
  const periodTitle = rentsDueTitle(t, unit, bucketBounds(moment(), unit));

  const [breakdownElement, setBreakdownElement] =
    useState<HTMLDivElement | null>(null);
  const [breakdownMinHeight, setBreakdownMinHeight] = useState(0);
  useEffect(() => {
    const card = breakdownElement?.firstElementChild;
    if (!card) {
      return;
    }
    const resizeObserver = new ResizeObserver(() =>
      setBreakdownMinHeight((current) =>
        Math.max(current, card.getBoundingClientRect().height)
      )
    );
    resizeObserver.observe(card);
    return () => resizeObserver.disconnect();
  }, [breakdownElement]);

  return (
    <Page
      description={t(
        'Rent collected, occupancy and unpaid rents of your properties at a glance.'
      )}
      title={t('Dashboard')}
      greeting={t('Welcome {firstName} {lastName}!', {
        firstName: store.user.firstName ?? '',
        lastName: store.user.lastName ?? ''
      })}
      actions={actions}
      headerLayout="stacked"
    >
      <div className="@container/dashboard flex flex-col gap-4 md:gap-6">
        <PropertyThresholdAlert />
        <div className="grid gap-4 md:gap-6 @min-[48rem]:grid-cols-2">
          <div className="grid grid-cols-2 content-start gap-4 md:gap-6">
            <div className="col-span-2">
              <OccupancyRateCard />
            </div>
            <TenantCountCard />
            <PropertyCountCard />
          </div>
          <ContractsNearRenewalCard />
        </div>
        <div>
          <StickyHeader className="mb-4 md:mb-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <h2
                className="min-w-0 truncate text-center text-sm font-medium md:text-left md:text-base"
                title={periodTitle}
              >
                {periodTitle}
              </h2>
              <PeriodUnitToggle unit={unit} />
            </div>
          </StickyHeader>
          <section className="flex flex-col gap-4 md:gap-6">
            <div className="grid gap-4 md:gap-6 @min-[40rem]:grid-flow-col @min-[40rem]:auto-cols-fr">
              <MonthRevenuesCard unit={unit} />
              <TopUnpaidCard unit={unit} />
            </div>
            <div
              ref={setBreakdownElement}
              style={{ minHeight: breakdownMinHeight }}
            >
              <RevenuesBreakdownCard unit={unit} />
            </div>
          </section>
        </div>
      </div>
      {dialogs}
    </Page>
  );
});

export default function Dashboard() {
  return <DashboardContent />;
}

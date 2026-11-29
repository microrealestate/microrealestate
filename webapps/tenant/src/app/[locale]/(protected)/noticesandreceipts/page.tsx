'use client';

import { Badge } from '@microrealestate/commonui/components/ui/badge';
import {
  Card,
  CardContent
} from '@microrealestate/commonui/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { LeaseDueDate } from '@/components/lease-due-date';
import { LeaseInfo } from '@/components/lease-info';
import Page from '@/components/page';
import { Link, useRouter } from '@/i18n/navigation';
import { QueryKeys } from '@/utils/fetch/queryKeys';
import { fetchAllTenantsClient } from '@/utils/fetch/tenant';

export default function NoticesAndReceiptsPage() {
  const t = useTranslations('common');
  const router = useRouter();
  const { data: leases, isLoading } = useQuery({
    queryKey: [QueryKeys.TENANTS],
    queryFn: fetchAllTenantsClient,
    refetchOnMount: 'always'
  });

  const shouldRedirect = !isLoading && leases?.length === 1;

  useEffect(() => {
    if (shouldRedirect && leases) {
      router.replace(`/noticesandreceipts/${leases[0].tenant.id}`);
    }
  }, [shouldRedirect, leases, router]);

  if (isLoading || !leases || leases.length === 0) return null;
  if (shouldRedirect) return null;

  return (
    <Page description={t('View your notices and receipts.')}>
      {leases.map((lease) => {
        const balanceDue = lease.balance < 0;
        const { unpaidCount } = lease;

        const badgeVariant = lease.late
          ? 'destructive'
          : balanceDue
            ? 'warning'
            : 'success';
        const badgeLabel = lease.late
          ? t('Late')
          : balanceDue
            ? t('{count} outstanding', { count: unpaidCount })
            : t('Up to date');

        return (
          <Link
            key={lease.tenant.id}
            href={`/noticesandreceipts/${lease.tenant.id}`}
          >
            <Card className="cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex flex-col gap-1 min-w-0">
                  <LeaseInfo lease={lease} />
                  <LeaseDueDate lease={lease} />
                </div>
                <Badge variant={badgeVariant} className="shrink-0 ml-4">
                  {badgeLabel}
                </Badge>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </Page>
  );
}

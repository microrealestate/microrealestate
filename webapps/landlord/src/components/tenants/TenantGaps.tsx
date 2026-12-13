import { useFormatNumber } from '@microrealestate/commonui/providers/CurrencyProvider';
import { cn } from '@microrealestate/commonui/utils';
import type { API } from '@microrealestate/shared';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback, useMemo } from 'react';
import { LuCheck } from 'react-icons/lu';
import type { TenantCheck, TenantGap } from '@/utils/tenantgaps';

export type TenantRow = {
  tenant: API.Landlord.Tenant.OccupantData;
  gaps: TenantGap[];
};

export type OpenTenant = (
  tenant: API.Landlord.Tenant.OccupantData,
  check?: TenantCheck
) => void;

export function useCheckLabels(): Record<TenantCheck, string> {
  const t = useTranslations('common');
  return useMemo(
    () => ({
      setup: t('Setup complete'),
      contact: t('Missing contact'),
      documents: t('Missing documents'),
      deposit: t('Deposit to collect')
    }),
    [t]
  );
}

export function useGapText() {
  const t = useTranslations('common');
  const formatNumber = useFormatNumber();
  return useCallback(
    ({ reason, count = 0, amount = 0 }: TenantGap) => {
      switch (reason) {
        case 'setup_unfinished':
          return t('To complete');
        case 'no_lease':
          return t('No lease');
        case 'no_property':
          return t('No property');
        case 'no_contact':
          return t('Email, phone');
        case 'no_email':
          return t('Email');
        case 'no_phone':
          return t('Phone');
        case 'documents_missing':
          return String(count);
        case 'documents_expiring':
          return t('{count, plural, one {# expiring} other {# expiring}}', {
            count
          });
        case 'deposit_missing':
          return formatNumber(amount);
      }
    },
    [t, formatNumber]
  );
}

export function TenantDetails({
  tenant
}: {
  tenant: API.Landlord.Tenant.OccupantData;
}) {
  const t = useTranslations('common');
  const status = tenant.terminated ? t('Lease ended') : t('Lease running');
  const propertyNames = [
    ...new Set(tenant.properties?.map(({ property }) => property?.name))
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <>
      <div
        title={propertyNames}
        className="truncate text-sm text-muted-foreground"
      >
        {propertyNames}
      </div>
      {tenant.lease ? (
        <div
          title={status}
          className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className={cn(
              'size-2 shrink-0 rounded-full',
              tenant.terminated ? 'bg-muted-foreground' : 'bg-success'
            )}
          />
          <span className="truncate">{tenant.lease.name}</span>
          <span className="sr-only">{status}</span>
        </div>
      ) : null}
    </>
  );
}

export function gapRank(gaps: TenantGap[]) {
  if (gaps.some(({ level }) => level === 'blocking')) {
    return 0;
  }
  return gaps.length ? 1 : 2;
}

export function GapCell({
  text,
  onClick
}: {
  text?: string;
  onClick: () => void;
}) {
  const t = useTranslations('common');
  const handleClick = (event: MouseEvent) => {
    event.stopPropagation();
    onClick();
  };

  if (!text) {
    return (
      <button
        type="button"
        aria-label={t('OK')}
        title={t('OK')}
        onClick={handleClick}
        className="mx-auto flex rounded-md p-1.5 text-muted-foreground"
      >
        <LuCheck className="size-4" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      title={text}
      onClick={handleClick}
      className="block w-full"
    >
      <GapValue text={text} className="w-full text-xs @5xl:text-sm" />
    </button>
  );
}

export function GapValue({
  text,
  className
}: {
  text: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'block truncate rounded-md bg-warning-subtle px-2 py-1.5 text-center font-semibold text-foreground',
        className
      )}
    >
      {text}
    </span>
  );
}

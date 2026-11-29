'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Lease } from '@/types';
import { getFormatDate } from '@/utils';

export function LeaseDueDate({
  lease
}: {
  lease: Pick<Lease, 'balance' | 'dueDate'>;
}) {
  const t = useTranslations('common');
  const locale = useLocale();

  if (lease.balance >= 0 || !lease.dueDate) return null;

  return (
    <span className="text-sm text-muted-foreground">
      {t('Pay by {date}', { date: getFormatDate(locale)(lease.dueDate) })}
    </span>
  );
}

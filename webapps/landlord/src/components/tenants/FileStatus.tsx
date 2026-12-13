import { Badge } from '@microrealestate/commonui/components/ui/badge';
import type { DocumentType, TemplateType } from '@microrealestate/shared';
import moment, { type Moment } from 'moment';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import type { IconType } from 'react-icons';
import {
  LuCircleAlert,
  LuCircleCheck,
  LuCircleMinus,
  LuClock
} from 'react-icons/lu';

export const FILE_STATUSES = [
  'missing',
  'expired',
  'expiring',
  'valid',
  'none'
] as const;

export type FileStatus = (typeof FILE_STATUSES)[number];

export const STATUSES_TO_FIX: FileStatus[] = ['missing', 'expired', 'expiring'];

const EXPIRY_WARNING_DAYS = 30;

export type FileRow = {
  template: TemplateType;
  versions: DocumentType[];
  required: boolean;
  status: FileStatus;
};

export function fileStatus(
  required: boolean,
  current: DocumentType | undefined,
  today: Moment
): FileStatus {
  if (!current) {
    return required ? 'missing' : 'none';
  }
  if (!current.expiryDate) {
    return 'valid';
  }
  const daysLeft = moment(current.expiryDate)
    .startOf('day')
    .diff(today, 'days');
  if (daysLeft <= 0) {
    return 'expired';
  }
  return daysLeft < EXPIRY_WARNING_DAYS ? 'expiring' : 'valid';
}

export function useFileStatusLabels(): Record<FileStatus, string> {
  const t = useTranslations('common');
  return useMemo(
    () => ({
      missing: t('Missing'),
      expired: t('Expired'),
      expiring: t('Expires soon'),
      valid: t('Valid'),
      none: t('Not provided')
    }),
    [t]
  );
}

const STATUS_BADGE: Record<
  FileStatus,
  {
    variant: 'warning' | 'secondary' | 'success';
    Icon: IconType;
  }
> = {
  missing: { variant: 'warning', Icon: LuCircleAlert },
  expired: { variant: 'warning', Icon: LuClock },
  expiring: { variant: 'warning', Icon: LuClock },
  valid: { variant: 'success', Icon: LuCircleCheck },
  none: { variant: 'secondary', Icon: LuCircleMinus }
};

export function FileStatusBadge({ status }: { status: FileStatus }) {
  const labels = useFileStatusLabels();
  const { variant, Icon } = STATUS_BADGE[status];
  return (
    <Badge variant={variant} className="gap-1.5 whitespace-nowrap">
      <Icon className="size-3.5" aria-hidden="true" />
      {labels[status]}
    </Badge>
  );
}

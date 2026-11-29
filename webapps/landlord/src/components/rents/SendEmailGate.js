import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@microrealestate/commonui/components/ui/popover';
import { useTranslations } from 'next-intl';
import { useStore } from '@/providers/StoreProvider';

export function useCanSendEmails() {
  const store = useStore();
  return !!store.organization.canSendEmails;
}

export function useSendEmailDisabledReason(rent) {
  const t = useTranslations('common');
  const store = useStore();

  if (!store.organization.canSendEmails) {
    return t('No email delivery service is set up.');
  }

  if (rent && !rent.occupant.hasContactEmails) {
    return t('This tenant has no email address.');
  }

  return null;
}

export function SendEmailPopover({ reason, children }) {
  if (!reason) {
    return children;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <span className="inline-flex">{children}</span>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={16}
        className="w-auto max-w-[min(20rem,calc(100vw-2rem))] p-3 text-sm"
      >
        {reason}
      </PopoverContent>
    </Popover>
  );
}

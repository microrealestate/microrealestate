import { useCallback } from 'react';
import { useMediaQuery } from 'usehooks-ts';
import { useRouter } from '@/i18n/navigation';
import { useStore } from '@/providers/StoreProvider';
import type { TenantCheck } from '@/utils/tenantgaps';
import TenantCardList from './TenantCardList';
import type { OpenTenant, TenantRow } from './TenantGaps';
import TenantTableView from './TenantTableView';

const TAB_OF_CHECK: Record<TenantCheck, string> = {
  setup: 'lease',
  contact: 'tenant',
  documents: 'documents',
  deposit: 'lease'
};

export default function TenantTable({ rows }: { rows: TenantRow[] }) {
  const store = useStore();
  const router = useRouter();
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const handleOpen = useCallback<OpenTenant>(
    (tenant, check) => {
      store.tenant.setSelected(tenant);
      const tab = check && TAB_OF_CHECK[check];
      router.push(`/tenants/${tenant._id}${tab ? `?tab=${tab}` : ''}`);
    },
    [store, router]
  );

  return isDesktop ? (
    <TenantTableView rows={rows} onOpen={handleOpen} />
  ) : (
    <TenantCardList rows={rows} onOpen={handleOpen} />
  );
}

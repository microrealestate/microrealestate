'use client';

import EmptyIllustration from '@microrealestate/commonui/components/illustrations/EmptyIllustration';
import { toast } from '@microrealestate/commonui/components/ui/sonner';
import type { API } from '@microrealestate/shared';
import { useQuery } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { LuCirclePlus } from 'react-icons/lu';
import Page from '@/components/Page';
import PaginatedList from '@/components/PaginatedList';
import SearchFilterBar, {
  type FilterValue,
  type SearchFilter,
  type SearchSelection,
  selectedValues
} from '@/components/SearchFilterBar';
import NewTenantDialog from '@/components/tenants/NewTenantDialog';
import {
  gapRank,
  type TenantRow,
  useCheckLabels
} from '@/components/tenants/TenantGaps';
import TenantTable from '@/components/tenants/TenantTable';
import { useStore } from '@/providers/StoreProvider';
import { fetchTenants, QueryKeys } from '@/utils/restcalls';
import { TENANT_CHECKS, tenantGaps } from '@/utils/tenantgaps';

type TenantFilters = {
  statuses: string[];
  leases: string[];
  checks: string[];
  searchText: string;
};

function _filterData(rows: TenantRow[], filters: TenantFilters) {
  let filteredItems = filters.statuses.length
    ? rows.filter(({ tenant }) => filters.statuses.includes(tenant.status))
    : rows;

  if (filters.leases.length) {
    filteredItems = filteredItems.filter(({ tenant }) =>
      filters.leases.includes(DOMPurify.sanitize(tenant.lease?.name ?? ''))
    );
  }

  if (filters.checks.length) {
    filteredItems = filteredItems.filter(({ gaps }) =>
      gaps.some(({ check }) => filters.checks.includes(check))
    );
  }

  if (filters.searchText) {
    const regExp = /\s|\.|-/gi;
    const cleanedSearchText = filters.searchText
      .toLowerCase()
      .replace(regExp, '');

    filteredItems = filteredItems.filter(
      ({ tenant: { isCompany, name, manager, contacts, properties } }) => {
        let found =
          name.replace(regExp, '').toLowerCase().indexOf(cleanedSearchText) !==
          -1;

        if (!found && isCompany) {
          found =
            (manager ?? '')
              .replace(regExp, '')
              .toLowerCase()
              .indexOf(cleanedSearchText) !== -1;
        }

        if (!found) {
          found = !!contacts
            ?.map(({ name: contact = '', email = '', phone1: phone = '' }) => ({
              contact: contact.replace(regExp, '').toLowerCase(),
              email: email.toLowerCase(),
              phone: phone.replace(regExp, '')
            }))
            .filter(
              ({ contact, email, phone }) =>
                contact.indexOf(cleanedSearchText) !== -1 ||
                email.indexOf(cleanedSearchText) !== -1 ||
                phone.indexOf(cleanedSearchText) !== -1
            ).length;
        }

        if (!found) {
          found = !!properties?.filter(
            ({ property: { name } }) =>
              name
                .replace(regExp, '')
                .toLowerCase()
                .indexOf(cleanedSearchText) !== -1
          ).length;
        }
        return found;
      }
    );
  }
  return filteredItems;
}

function Tenants() {
  const t = useTranslations('common');
  const store = useStore();
  const { isError, data, isLoading } = useQuery<
    API.Landlord.Tenant.OccupantData[]
  >({
    queryKey: [QueryKeys.TENANTS],
    queryFn: () => fetchTenants(store)
  });
  const [openNewTenantDialog, setOpenNewTenantDialog] = useState(false);
  const checkLabels = useCheckLabels();
  const [searchFilters, setSearchFilters] = useState<TenantFilters>({
    statuses: [],
    leases: [],
    checks: [],
    searchText: ''
  });
  const handleSearch = useCallback(
    (searched: SearchSelection, text: string) => {
      setSearchFilters({
        statuses: selectedValues(searched, 'filter.statuses'),
        leases: selectedValues(searched, 'filter.leases'),
        checks: selectedValues(searched, 'filter.checks'),
        searchText: text
      });
    },
    []
  );

  const onNewTenant = useCallback(() => {
    setOpenNewTenantDialog(true);
  }, []);

  const filters = useMemo<SearchFilter[]>(() => {
    const leaseSet = new Set<string>();
    data?.forEach((tenant) => {
      if (tenant?.lease) {
        leaseSet.add(tenant.lease.name);
      }
    });
    const leases = [...leaseSet].map((lease) => ({
      id: DOMPurify.sanitize(lease),
      label: lease
    }));

    const statuses: FilterValue[] = [
      { id: 'inprogress', label: t('Lease running'), isDefault: true },
      { id: 'stopped', label: t('Lease ended') }
    ];

    return [
      {
        id: 'filter.leases',
        label: t('Lease'),
        values: leases
      },
      {
        id: 'filter.statuses',
        label: t('Status'),
        isDefault: true,
        values: statuses
      },
      {
        id: 'filter.checks',
        label: t('To fix'),
        values: TENANT_CHECKS.map((check) => ({
          id: check,
          label: checkLabels[check]
        }))
      }
    ];
  }, [data, t, checkLabels]);

  const actions = useMemo(
    () => [
      {
        id: 'addTenant',
        label: t('Add a tenant'),
        icon: LuCirclePlus,
        onClick: onNewTenant
      }
    ],
    [onNewTenant, t]
  );

  const rows = useMemo(() => {
    const today = new Date();
    return (data ?? [])
      .map((tenant) => ({ tenant, gaps: tenantGaps(tenant, today) }))
      .sort((a, b) => gapRank(a.gaps) - gapRank(b.gaps));
  }, [data]);

  const filteredTenants = useMemo(
    () => _filterData(rows, searchFilters),
    [rows, searchFilters]
  );

  if (isError) {
    toast.error(t('Error fetching tenants'));
  }

  return (
    <Page
      description={t('Your tenants and the lease each of them signed.')}
      title={t('Tenants')}
      actions={actions}
      loading={isLoading}
      toolbar={
        <SearchFilterBar
          placeholder={t('Search by tenant, contact or property')}
          filters={filters}
          onSearch={handleSearch}
          className="grow"
        />
      }
    >
      {!data?.length ? (
        <EmptyIllustration
          label={t('No tenants found')}
          hint={t('Add a tenant to rent out one of your properties.')}
        />
      ) : !filteredTenants.length ? (
        <EmptyIllustration
          label={t('No tenant matches your search')}
          hint={t('Change the search text or the filters.')}
        />
      ) : (
        <PaginatedList items={filteredTenants}>
          {(pageTenants) => <TenantTable rows={pageTenants} />}
        </PaginatedList>
      )}
      <NewTenantDialog
        open={openNewTenantDialog}
        setOpen={setOpenNewTenantDialog}
      />
    </Page>
  );
}

export default function TenantsPage() {
  return <Tenants />;
}

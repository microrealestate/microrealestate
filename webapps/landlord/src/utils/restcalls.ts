import type { API } from '@microrealestate/shared';
import { flowResult } from 'mobx';
import moment, { type Moment } from 'moment';
import type Store from '../store/Store';
import apiClient from '../utils/apiClient';

export const QueryKeys = {
  ORGANIZATION: 'organization',
  PROPERTIES: 'properties',
  PROPERTY_COUNT: 'propertyCount',

  TENANTS: 'tenants',
  TENANT_COUNT: 'tenantCount',

  RENTS: 'rents',
  TOP_UNPAID: 'topUnpaid',
  OCCUPANCY_RATE: 'occupanceRate',

  REVENUES_BREAKDOWN: 'breakdownRevenues',
  REVENUES: 'revenues',

  LEASES: 'leases',
  RENTAL_ACTIVITIES: 'rentalActivities',

  CONTRACTS_NEAR_RENEWAL: 'contractsNearRenewal',

  TODOS: 'todos'
};

function dataOrThrow<T>(
  response: { status: number; data?: T },
  request: string
) {
  if (response.status !== 200 || response.data === undefined) {
    throw new Error(`${request} failed with status ${response.status}`);
  }
  return response.data;
}

export async function fetchOrganization(store: Store) {
  const response = await flowResult(store.organization.fetch());
  return dataOrThrow(response, 'fetch organization');
}

export async function createOrganization({
  store,
  organization
}: {
  store: Store;
  organization: API.Landlord.Realm.PostAddRealm.RequestBody;
}) {
  const response = await flowResult(store.organization.create(organization));
  if (response.status !== 200) {
    throw Object.assign(
      new Error(response.message || 'failed to create the organization'),
      { status: response.status }
    );
  }
  return response.data;
}

export async function updateOrganization({
  store,
  organization
}: {
  store: Store;
  organization: API.Landlord.Realm.PatchUpdateRealm.RequestBody;
}) {
  const response = await flowResult(store.organization.update(organization));
  if (response.status !== 200) {
    throw Object.assign(
      new Error(response.message || 'failed to update the organization'),
      { status: response.status }
    );
  }
  return response.data;
}

export async function testSmtpConnection({
  organizationId,
  smtp
}: {
  organizationId: string;
  smtp: API.Landlord.Realm.RealmThirdPartiesRequestBody['smtp'];
}) {
  const response = await apiClient.post(`/realms/${organizationId}/test-smtp`, {
    smtp
  });
  return response.data;
}

export async function provisionMember({
  firstname,
  lastname,
  email
}: {
  firstname: string;
  lastname: string;
  email: string;
}) {
  const response = await apiClient.post('/authenticator/landlord/members', {
    firstname,
    lastname,
    email
  });
  return response.data;
}

export async function deleteMemberAccount(email: string) {
  await apiClient.delete(
    `/authenticator/landlord/members/${encodeURIComponent(email)}`
  );
}

export async function fetchProperties(store: Store) {
  const response = await flowResult(store.property.fetch());
  return dataOrThrow(response, 'fetch properties');
}

export async function fetchTenants(store: Store) {
  const response = await flowResult(store.tenant.fetch());
  return dataOrThrow(response, 'fetch tenants');
}

export async function fetchTenantCount(year: number) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetTenantsCount.ResponseBody>(
      `/dashboard/tenants/count/${year}`
    );
  return response.data;
}

export async function fetchPropertyCount() {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetPropertiesCount.ResponseBody>(
      `/dashboard/properties/count`
    );
  return response.data;
}

export async function fetchOccupancyRate(year: number) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetOccupancyRate.ResponseBody>(
      `/dashboard/occupancy/${year}`
    );
  return response.data;
}

export async function fetchRevenues(
  period: API.Landlord.Dashboard.GetRevenues.RequestQuery
) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetRevenues.ResponseBody>(
      '/dashboard/revenues',
      { params: period }
    );
  return response.data;
}

export async function fetchRevenuesBreakdown(
  period: API.Landlord.Dashboard.GetRevenuesBreakdown.RequestQuery
) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetRevenuesBreakdown.ResponseBody>(
      '/dashboard/revenues/breakdown',
      { params: period }
    );
  return response.data;
}

export async function fetchTopUnpaid(
  period: API.Landlord.Dashboard.GetTopUnpaid.RequestQuery
) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetTopUnpaid.ResponseBody>(
      '/dashboard/rents/top-unpaid',
      { params: period }
    );
  return response.data;
}

export async function fetchRents(
  store: Store,
  period: { from: Moment; to: Moment } | null = null,
  updateStore = true
) {
  const range = period ?? {
    from: moment().startOf('month'),
    to: moment().endOf('month')
  };
  const response = updateStore
    ? await flowResult(store.rent.fetch(range))
    : await flowResult(store.rent.fetchWithoutUpdatingStore(range));
  return dataOrThrow(response, 'fetch rents');
}

export async function fetchLeases(store: Store) {
  const response = await flowResult(store.lease.fetch());
  return dataOrThrow(response, 'fetch leases');
}

export async function updateLease({
  store,
  lease
}: {
  store: Store;
  lease: API.Landlord.Lease.LeaseData;
}) {
  const response = await flowResult(store.lease.update(lease));
  return dataOrThrow(response, 'update lease');
}

export async function fetchRentalActivities(
  store: Store,
  year: number | string
) {
  const response = await flowResult(store.accounting.fetch(year));
  return dataOrThrow(response, 'fetch rental activities');
}

export async function fetchContractsNearRenewal(daysThreshold = 90) {
  const response =
    await apiClient.get<API.Landlord.Dashboard.GetContractsNearRenewal.ResponseBody>(
      `/dashboard/contracts/near-renewal?days=${daysThreshold}`
    );
  return response.data;
}

export async function fetchTodos() {
  const response =
    await apiClient.get<API.Landlord.Todo.GetAllTodos.ResponseBody>('/todos');
  return response.data;
}

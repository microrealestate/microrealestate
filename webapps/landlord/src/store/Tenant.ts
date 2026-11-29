import type { API } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, computed, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { errorStatus, updateItems } from './utils';

export type TenantFilters = { searchText?: string; status?: string[] };

export default class Tenant {
  selected: Partial<API.Landlord.Tenant.OccupantData> = {};
  filters: Required<TenantFilters> = {
    searchText: '',
    status: ['inprogress']
  };
  items: API.Landlord.Tenant.OccupantData[] = [];

  constructor() {
    makeObservable(this, {
      selected: observable,
      filters: observable,
      items: observable,
      filteredItems: computed,
      setSelected: action,
      setFilters: action,
      fetch: flow,
      fetchOne: flow,
      create: flow,
      update: flow,
      delete: flow
    });
  }

  get filteredItems(): API.Landlord.Tenant.OccupantData[] {
    let filteredItems =
      this.filters.status?.length === 0
        ? this.items
        : this.items.filter(({ status }) =>
            this.filters.status.includes(status)
          );

    if (this.filters.searchText) {
      const regExp = /\s|\.|-/gi;
      const cleanedSearchText = this.filters.searchText
        .toLowerCase()
        .replace(regExp, '');

      filteredItems = filteredItems.filter(
        ({ isCompany, name, manager, contacts, properties }) => {
          let found =
            name
              .replace(regExp, '')
              .toLowerCase()
              .indexOf(cleanedSearchText) !== -1;

          if (!found && isCompany) {
            found =
              manager
                ?.replace(regExp, '')
                .toLowerCase()
                .indexOf(cleanedSearchText) !== -1;
          }

          if (!found) {
            found = !!contacts
              ?.map(({ name = '', email = '', phone1 = '', phone2 = '' }) => ({
                contact: name.replace(regExp, '').toLowerCase(),
                email: email.toLowerCase(),
                phone: `${phone1} ${phone2}`.replace(regExp, '')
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

  setSelected = (tenant: Partial<API.Landlord.Tenant.OccupantData>) => {
    this.selected = tenant;
  };

  setFilters = ({ searchText = '', status = [] }: TenantFilters) => {
    this.filters = { searchText, status };
  };

  *fetch() {
    try {
      const response: AxiosResponse<API.Landlord.Tenant.OccupantData[]> =
        yield apiClient.get('/tenants');

      this.items = response.data;
      if (this.selected._id) {
        this.setSelected(
          this.items.find((item) => item._id === this.selected._id) || {}
        );
      }
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchOne(tenantId: string) {
    try {
      const response: AxiosResponse<API.Landlord.Tenant.OccupantData> =
        yield apiClient.get(`/tenants/${tenantId}`);
      const updatedTenant = response.data;
      this.items = updateItems(updatedTenant, this.items);
      if (this.selected?._id === updatedTenant._id) {
        this.setSelected(updatedTenant);
      }
      return { status: 200, data: updatedTenant };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *create(tenant: API.Landlord.Tenant.OccupantRequestBody) {
    try {
      const response: AxiosResponse<API.Landlord.Tenant.OccupantData> =
        yield apiClient.post('/tenants', tenant);
      const createdTenant = response.data;
      this.items = updateItems(createdTenant, this.items);

      return { status: 200, data: createdTenant };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *update(tenant: API.Landlord.Tenant.OccupantRequestBody) {
    try {
      const response: AxiosResponse<API.Landlord.Tenant.OccupantData> =
        yield apiClient.patch(`/tenants/${tenant._id}`, tenant);
      const updatedTenant = response.data;
      this.items = updateItems(updatedTenant, this.items);
      if (this.selected?._id === updatedTenant._id) {
        this.setSelected(updatedTenant);
      }
      return { status: 200, data: updatedTenant };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *delete(ids: string[]) {
    try {
      yield apiClient.delete(`/tenants/${ids.join(',')}`);
      this.items = this.items.filter((tenant) => !ids.includes(tenant._id));
      if (this.selected._id && ids.includes(this.selected._id)) {
        this.selected = {};
      }
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

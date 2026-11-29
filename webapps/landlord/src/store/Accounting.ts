import type { API } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, computed, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { errorStatus } from './utils';

export default class Accounting {
  data: Partial<API.Landlord.Accounting.GetAccounting.ResponseBody> = {};
  searchText = '';

  constructor() {
    makeObservable(this, {
      data: observable,
      searchText: observable,
      fetch: flow,
      filteredData: computed,
      setSearch: action
    });
  }

  setSearch(searchText: string) {
    this.searchText = searchText;
  }

  get filteredData(): Partial<API.Landlord.Accounting.GetAccounting.ResponseBody> {
    if (!this.searchText) {
      return this.data;
    }

    const incoming = this.data.incomingTenants?.filter((tenant) => {
      return tenant.name.toLowerCase().includes(this.searchText.toLowerCase());
    });

    const outgoing = this.data.outgoingTenants?.filter((tenant) => {
      return tenant.name.toLowerCase().includes(this.searchText.toLowerCase());
    });

    const settlements = this.data.settlements?.filter((settlement) => {
      return settlement.tenant
        .toLowerCase()
        .includes(this.searchText.toLowerCase());
    });

    return {
      ...this.data,
      incomingTenants: incoming || [],
      outgoingTenants: outgoing || [],
      settlements: settlements || []
    };
  }

  *fetch(year: number | string) {
    try {
      const response: AxiosResponse<API.Landlord.Accounting.GetAccounting.ResponseBody> =
        yield apiClient.get(`/accounting/${year}`);
      this.data = response.data;

      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

import type { API } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { errorStatus, updateItems } from './utils';

export default class Lease {
  selected: Partial<API.Landlord.Lease.LeaseData> = {};
  items: API.Landlord.Lease.LeaseData[] = [];

  constructor() {
    makeObservable(this, {
      selected: observable,
      setSelected: action,
      items: observable,
      fetch: flow,
      fetchOne: flow,
      create: flow,
      update: flow,
      delete: flow
    });
  }

  setSelected = (lease: Partial<API.Landlord.Lease.LeaseData>) => {
    this.selected = lease;
  };

  *fetch() {
    try {
      const response: AxiosResponse<API.Landlord.Lease.LeaseData[]> =
        yield apiClient.get('/leases');

      this.items = response.data;
      if (this.selected?._id) {
        this.selected =
          this.items.find(({ _id }) => this.selected._id === _id) || {};
      }
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchOne(leaseId: string) {
    try {
      const response: AxiosResponse<API.Landlord.Lease.LeaseData> =
        yield apiClient.get(`/leases/${leaseId}`);
      const updatedLease = response.data;
      this.items = updateItems(updatedLease, this.items);
      if (this.selected?._id === updatedLease._id) {
        this.selected = updatedLease;
      }
      return { status: 200, data: updatedLease };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *create(lease: Partial<API.Landlord.Lease.LeaseData>) {
    try {
      const response: AxiosResponse<API.Landlord.Lease.LeaseData> =
        yield apiClient.post('/leases', lease);
      const createdLease = response.data;
      this.items = updateItems(createdLease, this.items);

      return { status: 200, data: createdLease };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *update(lease: Partial<API.Landlord.Lease.LeaseData>) {
    try {
      const response: AxiosResponse<API.Landlord.Lease.LeaseData> =
        yield apiClient.patch(`/leases/${lease._id}`, lease);
      const updatedLease = response.data;
      this.items = updateItems(updatedLease, this.items);
      if (this.selected?._id === updatedLease._id) {
        this.selected = updatedLease;
      }
      return { status: 200, data: updatedLease };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *delete(ids: string[]) {
    try {
      yield apiClient.delete(`/leases/${ids.join(',')}`);
      this.items = this.items.filter((lease) => !ids.includes(lease._id));
      if (this.selected._id && ids.includes(this.selected._id)) {
        this.selected = {};
      }
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

import type { API } from '@microrealestate/shared';
import axios, { type AxiosResponse } from 'axios';
import _ from 'lodash';
import { action, flow, flowResult, makeObservable, observable } from 'mobx';
import type { Moment } from 'moment';
import type { MonthRents } from '../components/rents/types';
import apiClient from '../utils/apiClient';
import { errorStatus } from './utils';

export default class Rent {
  selected: Partial<API.Landlord.Rent.RentViewData> = {};
  items: API.Landlord.Rent.RentViewData[] = [];
  countAll: number | undefined = undefined;
  countPaid: number | undefined = undefined;
  countPartiallyPaid: number | undefined = undefined;
  countNotPaid: number | undefined = undefined;
  totalToPay: number | undefined = undefined;
  totalPaid: number | undefined = undefined;
  totalNotPaid: number | undefined = undefined;

  constructor() {
    makeObservable(this, {
      selected: observable,
      items: observable,
      countAll: observable,
      countPaid: observable,
      countPartiallyPaid: observable,
      countNotPaid: observable,
      totalToPay: observable,
      totalPaid: observable,
      totalNotPaid: observable,
      setSelected: action,
      fetchWithoutUpdatingStore: flow,
      fetch: flow,
      fetchOneTenantRent: flow,
      fetchTenantRents: flow,
      pay: flow,
      sendEmail: flow
    });
  }

  setSelected = (rent: Partial<API.Landlord.Rent.RentViewData>) => {
    this.selected = rent;
  };

  *fetchWithoutUpdatingStore({ from, to }: { from: Moment; to: Moment }) {
    try {
      const response: AxiosResponse<MonthRents> = yield apiClient.get(
        '/rents',
        {
          params: {
            from: from.format('YYYY-MM-DD'),
            to: to.format('YYYY-MM-DD')
          }
        }
      );
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetch(period: { from: Moment; to: Moment }) {
    try {
      const response: { status: number; data?: MonthRents } = yield flowResult(
        this.fetchWithoutUpdatingStore(period)
      );
      if (!response.data) {
        return response;
      }

      if (
        !_.isEqual(
          [
            this.countAll,
            this.countPaid,
            this.countPartiallyPaid,
            this.countNotPaid,
            this.totalToPay,
            this.totalPaid,
            this.totalNotPaid
          ],
          [
            response.data.overview.countAll,
            response.data.overview.countPaid,
            response.data.overview.countPartiallyPaid,
            response.data.overview.countNotPaid,
            response.data.overview.totalToPay,
            response.data.overview.totalPaid,
            response.data.overview.totalNotPaid
          ]
        )
      ) {
        this.countAll = response.data.overview.countAll;
        this.countPaid = response.data.overview.countPaid;
        this.countPartiallyPaid = response.data.overview.countPartiallyPaid;
        this.countNotPaid = response.data.overview.countNotPaid;
        this.totalToPay = response.data.overview.totalToPay;
        this.totalPaid = response.data.overview.totalPaid;
        this.totalNotPaid = response.data.overview.totalNotPaid;
      }

      if (!_.isEqual(this.items, response.data.rents)) {
        this.items = response.data.rents;
        if (this.selected?._id) {
          this.setSelected(
            this.items.find((item) => item._id === this.selected._id) || {}
          );
        }
      }
      return response;
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchOneTenantRent(tenantId: string, term: number | string) {
    try {
      const response: AxiosResponse<API.Landlord.Rent.GetTenantRentByTerm.ResponseBody> =
        yield apiClient.get(`/rents/tenant/${tenantId}/${term}`);

      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchTenantRents(tenantId: string) {
    try {
      const response: AxiosResponse<API.Landlord.Rent.GetTenantRents.ResponseBody> =
        yield apiClient.get(`/rents/tenant/${tenantId}`);
      return { status: 200, data: response.data };
    } catch (error) {
      console.error(error);
      return { status: errorStatus(error) };
    }
  }

  *pay(
    term: number | string,
    payment: API.Landlord.Rent.PatchRentPaymentRequestBody
  ) {
    try {
      const response: AxiosResponse<API.Landlord.Rent.RentViewData> =
        yield apiClient.patch(`/rents/payment/${payment._id}/${term}`, payment);
      const rent = response.data;
      const index = this.items.findIndex((item) => item._id === payment._id);
      if (index > -1) {
        this.items.splice(index, 1, rent);
      }
      if (this.selected?._id === payment._id) {
        this.setSelected(rent);
      }
      return 200;
    } catch (error) {
      return errorStatus(error);
    }
  }

  *sendEmail(payload: API.Landlord.Email.PostSendEmail.RequestBody) {
    try {
      yield apiClient.post('/emails', payload);
      return { status: 200 };
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      return { status: errorStatus(error), message };
    }
  }
}

import type { API } from '@microrealestate/shared';
import axios, { type AxiosResponse } from 'axios';
import { action, computed, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { errorStatus } from './utils';

export default class Organization {
  selected: API.Landlord.Realm.RealmData | undefined = undefined;

  constructor() {
    makeObservable(this, {
      selected: observable,
      setSelected: action,
      canSendEmails: computed,
      fetch: flow,
      create: flow,
      update: flow
    });
  }

  setSelected = (org: API.Landlord.Realm.RealmData | undefined) => {
    this.selected = org;
  };

  get canSendEmails() {
    return !!this.selected?.thirdParties?.smtp?.server;
  }

  *fetch() {
    try {
      const response: AxiosResponse<API.Landlord.Realm.GetRealm.ResponseBody> =
        yield apiClient.get('/realms');
      this.setSelected(response.data ?? undefined);
      return { status: 200, data: response.data };
    } catch (error) {
      console.error(error);
      return { status: errorStatus(error) };
    }
  }

  *create(organization: API.Landlord.Realm.PostAddRealm.RequestBody) {
    try {
      const response: AxiosResponse<API.Landlord.Realm.PostAddRealm.ResponseBody> =
        yield apiClient.post('/realms', organization);
      return { status: 200, data: response.data };
    } catch (error) {
      console.error(error);
      return { status: errorStatus(error), message: errorMessage(error) };
    }
  }

  *update(organization: API.Landlord.Realm.PatchUpdateRealm.RequestBody) {
    try {
      const response: AxiosResponse<API.Landlord.Realm.PatchUpdateRealm.ResponseBody> =
        yield apiClient.patch(`/realms/${organization._id}`, organization);
      return { status: 200, data: response.data };
    } catch (error) {
      console.error(error);
      return { status: errorStatus(error), message: errorMessage(error) };
    }
  }
}

function errorMessage(error: unknown) {
  return axios.isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message
    : undefined;
}

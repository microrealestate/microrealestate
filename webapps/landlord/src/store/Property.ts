import type { API } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, computed, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { resetPropertyThresholdAlert } from '../utils/propertyThresholdAlert';
import { errorStatus, updateItems } from './utils';

export type PropertyFilters = { searchText?: string; status?: string[] };

export default class Property {
  selected: Partial<API.Landlord.Property.PropertyWithOccupancyData> = {};
  filters: Required<PropertyFilters> = { searchText: '', status: ['vacant'] };
  items: API.Landlord.Property.PropertyWithOccupancyData[] = [];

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
      delete: flow,
      attach: flow,
      detach: flow
    });
  }

  get filteredItems(): API.Landlord.Property.PropertyWithOccupancyData[] {
    let filteredItems = this.items;
    if (this.filters.status?.length) {
      const typeFilters = this.filters.status.filter(
        (status) => !['vacant', 'occupied'].includes(status)
      );
      if (typeFilters.length) {
        filteredItems = filteredItems.filter(
          ({ type }) => !!type && typeFilters.includes(type)
        );
      }

      const statusFilters = this.filters.status.filter((status) =>
        ['vacant', 'occupied'].includes(status)
      );
      if (statusFilters.length) {
        filteredItems = filteredItems.filter(({ status }) =>
          statusFilters.includes(status)
        );
      }
    }

    if (this.filters.searchText) {
      const regExp = /\s|\.|-/gi;
      const cleanedSearchText = this.filters.searchText
        .toLowerCase()
        .replace(regExp, '');

      filteredItems = filteredItems.filter(
        ({ name }) =>
          name.replace(regExp, '').toLowerCase().indexOf(cleanedSearchText) !==
          -1
      );
    }
    return filteredItems;
  }

  setSelected = (
    property: Partial<API.Landlord.Property.PropertyWithOccupancyData>
  ) => {
    this.selected = property;
  };

  setFilters = ({ searchText = '', status = [] }: PropertyFilters) => {
    this.filters = { searchText, status };
  };

  *fetch() {
    try {
      const response: AxiosResponse<
        API.Landlord.Property.PropertyWithOccupancyData[]
      > = yield apiClient.get('/properties');

      this.items = response.data;
      if (this.selected?._id) {
        this.setSelected(
          this.items.find((item) => item._id === this.selected._id) || {}
        );
      }
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchOne(propertyId: string) {
    try {
      const response: AxiosResponse<API.Landlord.Property.PropertyWithOccupancyData> =
        yield apiClient.get(`/properties/${propertyId}`);
      const updatedProperty = response.data;
      this.items = updateItems(updatedProperty, this.items);
      if (this.selected?._id === updatedProperty._id) {
        this.selected = updatedProperty;
      }
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *create(
    property: Partial<API.Landlord.Property.PostAddProperty.RequestBody>
  ) {
    try {
      const response: AxiosResponse<API.Landlord.Property.PropertyWithOccupancyData> =
        yield apiClient.post('/properties', property);
      const createdProperty = response.data;
      resetPropertyThresholdAlert();
      this.items = updateItems(createdProperty, this.items);

      return { status: 200, data: createdProperty };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *update(
    property: Partial<API.Landlord.Property.PutUpdateProperty.RequestBody>
  ) {
    try {
      const response: AxiosResponse<API.Landlord.Property.PropertyWithOccupancyData> =
        yield apiClient.patch(`/properties/${property._id}`, property);
      const updatedProperty = response.data;
      resetPropertyThresholdAlert();
      this.items = updateItems(updatedProperty, this.items);
      if (this.selected?._id === updatedProperty._id) {
        this.setSelected(updatedProperty);
      }
      return { status: 200, data: updatedProperty };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *attach(parentId: string, ids: string[]) {
    try {
      const response: AxiosResponse<
        API.Landlord.Property.PropertyWithOccupancyData[]
      > = yield apiClient.post(`/properties/${parentId}/children`, {
        ids
      });
      resetPropertyThresholdAlert();
      for (const attachedProperty of response.data) {
        this.items = updateItems(attachedProperty, this.items);
      }
      return { status: 200, data: response.data };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *detach(parentId: string, ids: string[]) {
    try {
      yield apiClient.delete(
        `/properties/${parentId}/children/${ids.join(',')}`
      );
      resetPropertyThresholdAlert();
      this.items = this.items.map((property) =>
        ids.includes(property._id) && property.parentId === parentId
          ? { ...property, parentId: undefined }
          : property
      );
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *delete(ids: string[]) {
    try {
      yield apiClient.delete(`/properties/${ids.join(',')}`);
      resetPropertyThresholdAlert();
      this.items = this.items
        .filter((property) => !ids.includes(property._id))
        .map((property) =>
          property.parentId && ids.includes(property.parentId)
            ? { ...property, parentId: undefined }
            : property
        );
      if (this.selected._id && ids.includes(this.selected._id)) {
        this.selected = {};
      }
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

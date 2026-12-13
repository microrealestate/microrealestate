import type { DocumentType } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, flow, makeObservable, observable } from 'mobx';

import apiClient from '../utils/apiClient';
import { errorStatus, updateItems } from './utils';

export default class Document {
  selected: Partial<DocumentType> = {};
  items: DocumentType[] = [];

  constructor() {
    makeObservable(this, {
      selected: observable,
      setSelected: action,
      items: observable,
      fetchTenant: flow,
      fetchOne: flow,
      create: flow,
      update: flow,
      delete: flow
    });
  }

  setSelected = (document: Partial<DocumentType>) => {
    this.selected = document;
  };

  *fetchTenant(tenantId: string) {
    try {
      const response: AxiosResponse<DocumentType[]> = yield apiClient.get(
        `/documents/tenant/${tenantId}`
      );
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

  *fetchOne(documentId: string) {
    try {
      const response: AxiosResponse<DocumentType> = yield apiClient.get(
        `/documents/${documentId}`
      );
      const updatedDocument = response.data;
      this.items = updateItems(updatedDocument, this.items);
      if (this.selected?._id === updatedDocument._id) {
        this.selected = updatedDocument;
      }
      return { status: 200, data: updatedDocument };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *create(
    document: Partial<DocumentType> & {
      tenantId?: string;
      leaseId?: string;
      templateId?: string;
    }
  ) {
    try {
      const response: AxiosResponse<DocumentType> = yield apiClient.post(
        '/documents',
        document
      );
      const createdDocument = response.data;
      this.items = updateItems(createdDocument, this.items);

      return { status: 200, data: createdDocument };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *update(document: Partial<DocumentType>) {
    try {
      const response: AxiosResponse<DocumentType> = yield apiClient.patch(
        '/documents',
        document
      );
      const updatedDocument = response.data;
      this.items = updateItems(updatedDocument, this.items);
      if (this.selected?._id === updatedDocument._id) {
        this.selected = updatedDocument;
      }
      return { status: 200, data: updatedDocument };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *delete(ids: string[]) {
    try {
      yield apiClient.patch('/documents/trash', { ids });
      this.items = this.items.filter((document) => !ids.includes(document._id));
      if (this.selected._id && ids.includes(this.selected._id)) {
        this.selected = {};
      }
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

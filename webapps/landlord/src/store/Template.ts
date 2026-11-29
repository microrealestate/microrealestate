import type { TemplateType } from '@microrealestate/shared';
import type { AxiosResponse } from 'axios';
import { action, flow, makeObservable, observable } from 'mobx';

import type { Field } from '../components/RichTextEditor/FieldMenu';
import apiClient from '../utils/apiClient';
import { errorStatus, updateItems } from './utils';

export default class Template {
  selected: Partial<TemplateType> = {};
  items: TemplateType[] = [];
  fields: Field[] = [];

  constructor() {
    makeObservable(this, {
      selected: observable,
      setSelected: action,
      items: observable,
      fetch: flow,
      fetchOne: flow,
      create: flow,
      update: flow,
      delete: flow,
      fields: observable,
      fetchFields: flow
    });
  }

  setSelected = (template: Partial<TemplateType>) => {
    this.selected = template;
  };

  *fetch() {
    try {
      const response: AxiosResponse<TemplateType[]> =
        yield apiClient.get('/templates');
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

  *fetchOne(templateId: string) {
    try {
      const response: AxiosResponse<TemplateType> = yield apiClient.get(
        `/templates/${templateId}`
      );
      const updatedTemplate = response.data;
      this.items = updateItems(updatedTemplate, this.items);
      if (this.selected?._id === updatedTemplate._id) {
        this.selected = updatedTemplate;
      }
      return { status: 200, data: updatedTemplate };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *create(template: Partial<TemplateType>) {
    try {
      const response: AxiosResponse<TemplateType> = yield apiClient.post(
        '/templates',
        template
      );
      const createdTemplate = response.data;
      this.items = updateItems(createdTemplate, this.items);

      return { status: 200, data: createdTemplate };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *update(template: Partial<TemplateType>) {
    try {
      const response: AxiosResponse<TemplateType> = yield apiClient.patch(
        '/templates',
        template
      );
      const updatedTemplate = response.data;
      this.items = updateItems(updatedTemplate, this.items);
      if (this.selected?._id === updatedTemplate._id) {
        this.selected = updatedTemplate;
      }
      return { status: 200, data: updatedTemplate };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *delete(ids: string[]) {
    try {
      yield apiClient.delete(`/templates/${ids.join(',')}`);
      this.items = this.items.filter((template) => !ids.includes(template._id));
      if (this.selected._id && ids.includes(this.selected._id)) {
        this.selected = {};
      }
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }

  *fetchFields() {
    try {
      const response: AxiosResponse<Field[]> =
        yield apiClient.get('/templates/fields');
      this.fields = response.data;
      return { status: 200 };
    } catch (error) {
      return { status: errorStatus(error) };
    }
  }
}

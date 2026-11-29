import type { Harvest } from './harvest.js';
import { harvestI18nNode } from './i18nnode.js';
import { harvestNextIntl } from './nextintl.js';

export interface Target {
  name: string;
  dir: string;
  localesDir: string;
  localeFile: (locale: string) => string;
  harvest: (dir: string) => Harvest;
}

const CODE = ['src/**/*.{js,ts}', '!src/**/*.test.ts'];

export const TARGETS: Target[] = [
  {
    name: 'landlord',
    dir: 'webapps/landlord',
    localesDir: 'locales',
    localeFile: (locale) => `${locale}/common.json`,
    harvest: harvestNextIntl
  },
  {
    name: 'tenant',
    dir: 'webapps/tenant',
    localesDir: 'locales',
    localeFile: (locale) => `${locale}/common.json`,
    harvest: harvestNextIntl
  },
  {
    name: 'api',
    dir: 'services/api',
    localesDir: 'src/locales',
    localeFile: (locale) => `${locale}.json`,
    harvest: (dir) => harvestI18nNode(dir, { code: CODE })
  },
  {
    name: 'emailer',
    dir: 'services/emailer',
    localesDir: 'src/locales',
    localeFile: (locale) => `${locale}.json`,
    harvest: (dir) =>
      harvestI18nNode(dir, {
        code: CODE,
        handlebars: ['src/emails/**/*.hbs']
      })
  },
  {
    name: 'pdfgenerator',
    dir: 'services/pdfgenerator',
    localesDir: 'templates/locales',
    localeFile: (locale) => `${locale}.json`,
    harvest: (dir) =>
      harvestI18nNode(dir, { code: CODE, ejs: ['templates/**/*.ejs'] })
  }
];

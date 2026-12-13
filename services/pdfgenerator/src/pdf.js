import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { formatError, logger } from '@microrealestate/common';
import { Mutex } from 'async-mutex';
import ejs from 'ejs';
import dataPicker from './datapicker';
import {
  PDF_DIRECTORY,
  TEMPLATES_DIRECTORY,
  TEMPORARY_DIRECTORY
} from './directories';
import * as PdfEngine from './engine/chromeheadless';
import templateFunctions from './utils/templatefunctions';

const mutex = new Mutex();

const DOCUMENT_IDS = Object.freeze([
  'receipt',
  'rentnotice',
  'rentnotice_reminder',
  'rentnotice_last_reminder'
]);

export function isDocumentId(documentId) {
  return DOCUMENT_IDS.includes(documentId);
}

export function toDownloadName(name) {
  const safeName = String(name || '')
    .replace(/[^\p{L}\p{N} ._-]+/gu, '_')
    .replace(/^[ ._]+/, '')
    .slice(0, 120);
  return `${safeName || 'document'}.pdf`;
}

const settings = {
  'view engine': ejs.renderFile,
  'pdf engine': PdfEngine
};

export function set(key, value) {
  settings[key] = value;
}

export async function start() {
  if (!fs.existsSync(PDF_DIRECTORY)) {
    fs.mkdirSync(PDF_DIRECTORY);
  }
  if (!fs.existsSync(TEMPORARY_DIRECTORY)) {
    fs.mkdirSync(TEMPORARY_DIRECTORY);
  }
  await settings['pdf engine'].start();
}

export async function exit() {
  try {
    for (const entry of fs.readdirSync(TEMPORARY_DIRECTORY)) {
      fs.rmSync(path.join(TEMPORARY_DIRECTORY, entry), {
        recursive: true,
        force: true
      });
    }
  } catch (error) {
    logger.error(formatError(error));
  }
  await settings['pdf engine'].exit();
}

export async function generate(documentId, params) {
  if (!isDocumentId(documentId)) {
    throw new Error('unknown document');
  }

  const templateFile = path.join(TEMPLATES_DIRECTORY, `${documentId}.ejs`);

  return await mutex.runExclusive(async () => {
    const data = await dataPicker(documentId, params);
    const html = await settings['view engine'](
      templateFile,
      {
        ...data,
        _: templateFunctions({
          locale: data.landlord.locale,
          currency: data.landlord.currency
        })
      },
      { root: TEMPLATES_DIRECTORY }
    );

    const file = await settings['pdf engine'].generate(
      documentId,
      html,
      randomUUID()
    );
    return { file, downloadName: toDownloadName(data.fileName) };
  });
}

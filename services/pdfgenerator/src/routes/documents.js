import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Collections,
  DateFormat,
  Format,
  formatError,
  logger,
  Middlewares,
  ServiceError,
  Storage
} from '@microrealestate/common';
import {
  customFieldKey,
  LAST_DAY_OF_MONTH,
  PROPERTY_KIND_LABELS,
  paymentTimingOf,
  RENT_FREQUENCY_LABELS,
  RENT_PAYMENT_TIMING_LABELS,
  rentDueRule,
  rentFrequencyOf
} from '@microrealestate/shared';
import express from 'express';
import fs from 'fs-extra';
import i18n from 'i18n';
import moment from 'moment';
import * as pdf from '../pdf';
import { resolveMarker } from '../utils/templatemarker';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIRECTORY = path.join(__dirname, '..', '..', 'uploads');

async function _getTempate(organization, templateId) {
  const template = await Collections.Template.findOne({
    _id: templateId,
    realmId: organization._id
  }).lean();

  return template;
}

async function _getTemplateValues(organization, tenantId, leaseId) {
  const tenant = await Collections.Tenant.findOne({
    _id: tenantId,
    realmId: organization._id
  })
    .populate('properties.propertyId')
    .lean();

  const lease = await Collections.Lease.findOne({
    _id: leaseId,
    realmId: organization._id
  }).lean();

  const PropertyGlobals = tenant.properties.reduce(
    (acc, { rent, expenses = [], property: { surface } }) => {
      acc.rentAmount += rent;
      acc.expensesAmount +=
        expenses.reduce((sum, { amount }) => {
          sum += amount;
          return sum;
        }, 0) || 0;
      acc.surface += surface;
      return acc;
    },
    { rentAmount: 0, expensesAmount: 0, vatAmount: 0, surface: 0 }
  );

  if (tenant.discount) {
    PropertyGlobals.rentAmount -= tenant.discount;
  }

  if (tenant.isVat && tenant.vatRatio) {
    PropertyGlobals.vatAmount =
      Math.round(
        (PropertyGlobals.rentAmount + PropertyGlobals.expensesAmount) *
          tenant.vatRatio *
          100
      ) / 100;
  }

  const landlordCompanyInfo = organization.companyInfo
    ? {
        ...organization.companyInfo,
        capital: organization.companyInfo.capital
          ? Format.formatCurrency(
              organization.locale,
              organization.currency,
              organization.companyInfo.capital
            )
          : ''
      }
    : null;

  moment.locale(organization.locale);
  const today = moment();
  const templateValues = {
    current: {
      date: today.format('LL'),
      location: organization.addresses?.[0]?.city
    },

    landlord: {
      name: organization.name,
      contact: organization.contacts?.[0] || {},
      address: organization.addresses?.[0] || {},
      companyInfo: landlordCompanyInfo
    },

    tenant: {
      name: tenant?.name,

      companyInfo: {
        legalRepresentative: tenant?.manager,
        legalStructure: tenant?.legalForm,
        capital: tenant?.capital
          ? Format.formatCurrency(
              organization.locale,
              organization.currency,
              tenant.capital
            )
          : '',
        ein: tenant?.siret,
        dos: tenant?.rcs
      },

      address: {
        street1: tenant?.street1,
        street2: tenant?.street2,
        zipCode: tenant?.zipCode,
        city: tenant?.city,
        state: tenant?.state,
        country: tenant?.country
      },

      contacts:
        tenant?.contacts.map(({ name, email, phone1, phone2 }) => ({
          name,
          email,
          phone1,
          phone2
        })) || []
    },

    properties: {
      total: {
        surface: Format.formatNumber(
          organization.locale,
          PropertyGlobals.surface
        ),
        rentAmount: Format.formatCurrency(
          organization.locale,
          organization.currency,
          PropertyGlobals.rentAmount
        ),
        expensesAmount: Format.formatCurrency(
          organization.locale,
          organization.currency,
          PropertyGlobals.expensesAmount
        ),
        allInclusiveRentAmount: Format.formatCurrency(
          organization.locale,
          organization.currency,
          PropertyGlobals.rentAmount + PropertyGlobals.expensesAmount
        ),
        allInclusiveRentWithVATAmount: Format.formatCurrency(
          organization.locale,
          organization.currency,
          PropertyGlobals.rentAmount +
            PropertyGlobals.expensesAmount +
            PropertyGlobals.vatAmount
        )
      },
      list: tenant?.properties.map(({ propertyId: unit, property, rent }) => {
        const { name, description, type, surface, address } =
          property || unit || {};
        return {
          name,
          description,
          type: _propertyTypeLabel(organization.locale, type),
          rent: Format.formatCurrency(
            organization.locale,
            organization.currency,
            rent
          ),
          surface: Format.formatNumber(organization.locale, surface),
          address,
          customField: _customFieldsByKey(unit?.customFields)
        };
      })
    },

    lease: {
      name: lease?.name,
      description: lease?.description,
      numberOfTerms: lease?.numberOfTerms,
      timeRange: lease?.timeRange,
      beginDate: moment(tenant.beginDate, DateFormat.DATE_FORMAT).format('LL'),
      endDate: moment(tenant.endDate, DateFormat.DATE_FORMAT).format('LL'),
      deposit: Format.formatCurrency(
        organization.locale,
        organization.currency,
        tenant.expectedSecurityDeposit || 0
      ),
      rentFrequency: _rentFrequencyLabel(organization.locale, lease),
      paymentTiming: lease
        ? i18n.__({
            phrase: RENT_PAYMENT_TIMING_LABELS[paymentTimingOf(lease)],
            locale: organization.locale
          })
        : '',
      rentDueDay: _rentDueDayText(organization.locale, lease)
    }
  };
  return templateValues;
}

const TERM_PATTERN = /^\d{4}(\d{2}){0,3}$/;

function validatePdfParams(req, res, next) {
  if (
    !pdf.isDocumentId(req.params.document) ||
    !TERM_PATTERN.test(req.params.term)
  ) {
    return res.sendStatus(404);
  }
  return next();
}

async function verifyReceiptAccess(req, res, next) {
  if (req.user.type === 'landlord') {
    return next();
  }

  if (!['receipt', 'rentnotice'].includes(req.params.document)) {
    return res.sendStatus(403);
  }

  let tenant;
  try {
    tenant = await Collections.Tenant.findOne({
      _id: req.params.id,
      'contacts.email': Middlewares.getCallerEmail(req)
    })
      .collation({ locale: 'en', strength: 2 })
      .lean();
  } catch {
    return res.sendStatus(403);
  }

  if (!tenant) {
    return res.sendStatus(403);
  }

  req.realm = { _id: tenant.realmId };
  return next();
}

function _propertyTypeLabel(locale, type) {
  const phrase = PROPERTY_KIND_LABELS[type];
  return phrase ? i18n.__({ phrase, locale }) : type;
}

const QUARTER_DUE_DAY_PHRASES = [
  [
    'Day {{day}} of the first month of each quarter',
    'The last day of the first month of each quarter'
  ],
  [
    'Day {{day}} of the second month of each quarter',
    'The last day of the second month of each quarter'
  ],
  [
    'Day {{day}} of the third month of each quarter',
    'The last day of the third month of each quarter'
  ]
];

function _rentFrequencyLabel(locale, lease) {
  const phrase = lease && RENT_FREQUENCY_LABELS[rentFrequencyOf(lease)];
  return phrase ? i18n.__({ phrase, locale }) : '';
}

function _rentDueDayPhrase(lease) {
  const frequency = rentFrequencyOf(lease);
  if (frequency === 'days') return ['Every day', {}];
  const due = rentDueRule(lease);
  if (!due) return undefined;
  const { dueDay, dueMonth } = due;
  const last = dueDay === LAST_DAY_OF_MONTH;
  switch (frequency) {
    case 'weeks':
      return ['Every {{weekday}}', { weekday: moment.weekdays(dueDay % 7) }];
    case 'months':
      return last
        ? ['The last day of each month', {}]
        : ['Day {{day}} of each month', { day: dueDay }];
    case 'quarters': {
      const [dayPhrase, lastPhrase] =
        QUARTER_DUE_DAY_PHRASES[(dueMonth ?? 1) - 1] ??
        QUARTER_DUE_DAY_PHRASES[0];
      return last ? [lastPhrase, {}] : [dayPhrase, { day: dueDay }];
    }
    case 'years':
      if (!dueMonth) {
        return last
          ? ['The last day of the month each lease year starts', {}]
          : [
              'Day {{day}} of the month each lease year starts',
              { day: dueDay }
            ];
      }
      return last
        ? [
            'The last day of {{month}} each year',
            { month: moment.months(dueMonth - 1) }
          ]
        : [
            'Day {{day}} of {{month}} each year',
            { day: dueDay, month: moment.months(dueMonth - 1) }
          ];
    default:
      return undefined;
  }
}

function _rentDueDayText(locale, lease) {
  const due = lease && _rentDueDayPhrase(lease);
  if (!due) return '';
  const [phrase, values] = due;
  return i18n.__({ phrase, locale }, values);
}

function _customFieldsByKey(customFields) {
  const values = {};
  for (const { label, value } of customFields ?? []) {
    const key = label ? customFieldKey(label) : '';
    if (key && value && !(key in values)) {
      values[key] = value;
    }
  }
  return values;
}

function _resolveTemplates(element, templateValues) {
  if (element.content) {
    element.content = element.content.map((childElement) =>
      _resolveTemplates(childElement, templateValues)
    );
  }

  if (element.type === 'template') {
    element.type = 'text';
    element.text = resolveMarker(element.attrs?.id, templateValues) || ' ';
    delete element.attrs;
  }
  return element;
}

export default function () {
  const documentsApi = express.Router();
  const stageUpload = Storage.stageUploadMiddleware({
    uploadsDir: UPLOADS_DIRECTORY
  });

  documentsApi.get(
    '/:document/:id/:term',
    Middlewares.onlyCallers(['landlord', 'tenant']),
    validatePdfParams,
    Middlewares.asyncWrapper(verifyReceiptAccess),
    Middlewares.asyncWrapper(async (req, res) => {
      try {
        logger.debug(`generate pdf file for ${JSON.stringify(req.params)}`);
        const { file: pdfFile, downloadName } = await pdf.generate(
          req.params.document,
          {
            ...req.params,
            realmId: req.realm?._id
          }
        );
        return res.download(pdfFile, downloadName, (err) => {
          if (err) {
            logger.error(`error sending pdf file ${pdfFile}`);
            logger.error(err);
          }
          fs.remove(pdfFile).catch(() => {});
        });
      } catch (error) {
        logger.error(formatError(error));
        throw new ServiceError('document not found', 404);
      }
    })
  );

  documentsApi.use(Middlewares.onlyCallers(['landlord']));

  documentsApi.get(
    '/tenant/:id',
    Middlewares.asyncWrapper(async (req, res) => {
      const organizationId = req.realm._id;
      const tenantId = req.params.id;

      const documentsFound = await Collections.Document.find({
        realmId: organizationId,
        'relatesTo.tenants': { $in: [tenantId] }
      })?.lean();

      return res.status(200).json(documentsFound);
    })
  );

  documentsApi.get(
    '/:id',
    Middlewares.asyncWrapper(async (req, res) => {
      const documentId = req.params.id;

      if (!documentId) {
        logger.error('missing document id');
        throw new ServiceError('missing fields', 422);
      }

      const documentFound = await Collections.Document.findOne({
        _id: documentId,
        realmId: req.realm._id
      })?.lean();

      if (!documentFound) {
        logger.warn(`document ${documentId} not found`);
        throw new ServiceError('document not found', 404);
      }

      if (documentFound.type === 'text') {
        return res.status(200).json(documentFound);
      }

      if (documentFound.type === 'file') {
        if (!documentFound?.url) {
          logger.error('document url required');
          throw new ServiceError('missing fields', 422);
        }

        if (documentFound.mimeType) {
          res.setHeader('Content-Type', documentFound.mimeType);
        }
        res.setHeader(
          'Content-Disposition',
          Storage.attachmentHeader(documentFound.name)
        );
        res.setHeader('X-Content-Type-Options', 'nosniff');

        const stream = await Storage.getDocumentStream(documentFound.url, {
          uploadsDir: UPLOADS_DIRECTORY
        });
        stream.on('error', (err) => {
          logger.error(`error streaming document ${documentId}`);
          logger.error(err);
          if (!res.headersSent) {
            res.status(500).end();
          } else {
            res.destroy(err);
          }
        });
        return stream.pipe(res);
      }

      logger.error(`document ${documentId} not found`);
      throw new ServiceError('document not found', 404);
    })
  );

  documentsApi.post(
    '/upload',
    stageUpload,
    Middlewares.asyncWrapper(async (req, res) => {
      if (!req.file) {
        throw new ServiceError('missing fields', 422);
      }
      const { key, fileName } = Storage.buildStorageKey({
        realmName: req.realm.name,
        realmId: String(req.realm._id),
        folder: req.body.folder || '',
        fileName: req.body.fileName,
        mimeType: req.file.mimetype
      });
      try {
        const data = await Storage.persistDocument({
          stagedPath: req.file.path,
          key,
          fileName,
          uploadsDir: UPLOADS_DIRECTORY
        });
        return res.status(201).send(data);
      } catch (error) {
        throw new ServiceError(error, 500);
      }
    })
  );

  documentsApi.post(
    '/',
    Middlewares.asyncWrapper(async (req, res) => {
      const dataSet = req.body || {};

      const relatesTo = {};

      let template;
      if (dataSet.templateId) {
        relatesTo.template = dataSet.templateId;
        template = await _getTempate(req.realm, dataSet.templateId);
        if (!template) {
          throw new ServiceError('template not found', 404);
        }
      }

      if (dataSet.tenantId) {
        relatesTo.tenants = [dataSet.tenantId];
      }

      if (dataSet.leaseId) {
        relatesTo.leases = [dataSet.leaseId];
      }

      const type = dataSet.type || template?.type;
      const name = dataSet.name || template?.name;
      if (!type || !name) {
        throw new ServiceError('missing fields', 422);
      }

      const documentToCreate = {
        realmId: req.realm._id,
        relatesTo,
        type,
        name,
        description: dataSet.description || '',
        folder: dataSet.folder,
        createdDate: DateFormat.formatDate(dataSet.createdDate)
      };

      if (documentToCreate.type === 'text') {
        documentToCreate.contents = '';
        documentToCreate.html = '';
        if (template) {
          const templateValues = await _getTemplateValues(
            req.realm,
            dataSet.tenantId,
            dataSet.leaseId
          );

          documentToCreate.contents = _resolveTemplates(
            template.contents,
            templateValues
          );
        }
      }

      if (documentToCreate.type === 'file') {
        documentToCreate.mimeType = dataSet.mimeType || '';
        documentToCreate.expiryDate =
          DateFormat.formatDate(dataSet.expiryDate) || '';
        documentToCreate.url = dataSet.url || '';
        if (
          documentToCreate.url &&
          !Storage.isInRealmFolder(
            documentToCreate.url,
            req.realm.name,
            String(req.realm._id)
          )
        ) {
          throw new ServiceError('invalid document url', 422);
        }
        if (documentToCreate.url) {
          documentToCreate.folder = `/${documentToCreate.url
            .split('/')
            .slice(1, -1)
            .join('/')}`;
        }
      }

      let createdDocument;
      try {
        createdDocument = await Collections.Document.create(documentToCreate);
      } catch (error) {
        if (documentToCreate.type === 'file' && documentToCreate.url) {
          await Storage.deleteDocuments([{ url: documentToCreate.url }], {
            uploadsDir: UPLOADS_DIRECTORY
          }).catch(() => {});
        }
        throw error;
      }
      return res.status(201).json(createdDocument);
    })
  );

  documentsApi.patch(
    '/',
    Middlewares.asyncWrapper(async (req, res) => {
      const organizationId = req.realm._id;
      if (!req.body._id) {
        logger.error('document id is missing');
        throw new ServiceError('missing fields', 422);
      }

      const doc = req.body || {};

      const editableFields = [
        'name',
        'description',
        'folder',
        'createdDate',
        'expiryDate',
        ...(doc.type === 'text' ? ['contents', 'html'] : [])
      ];

      const update = editableFields.reduce((acc, field) => {
        if (!(field in doc)) {
          return acc;
        }
        if (field === 'createdDate') {
          acc[field] = DateFormat.formatDate(doc[field]);
        } else if (field === 'expiryDate') {
          acc[field] = DateFormat.formatDate(doc[field]) || '';
        } else {
          acc[field] = doc[field];
        }
        return acc;
      }, {});

      const updatedDocument = await Collections.Document.findOneAndUpdate(
        {
          _id: doc._id,
          realmId: organizationId
        },
        { $set: update },
        { new: true }
      );

      if (!updatedDocument) {
        throw new ServiceError('document not found', 404);
      }

      return res.status(201).json(updatedDocument);
    })
  );

  documentsApi.patch(
    '/trash',
    Middlewares.asyncWrapper(async (req, res) => {
      const organizationId = req.realm._id;
      const ids = req.body?.ids;
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ServiceError('missing fields', 422);
      }

      const result = await Collections.Document.updateMany(
        { _id: { $in: ids }, realmId: organizationId },
        { $set: { deletedAt: DateFormat.now() } }
      );

      return res.status(200).json({ trashed: result.matchedCount });
    })
  );

  documentsApi.post(
    '/purge',
    Middlewares.asyncWrapper(async (req, res) => {
      const organizationId = req.realm._id;
      const ids = req.body?.ids;
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new ServiceError('missing fields', 422);
      }

      const documents = await Collections.Document.find({
        _id: { $in: ids },
        realmId: organizationId
      })
        .setOptions({ includeDeleted: true })
        .lean();

      if (!documents?.length) {
        throw new ServiceError('document not found', 404);
      }

      const fileDocs = documents.filter(
        (doc) => doc.type === 'file' && doc.url
      );

      await Storage.deleteDocuments(fileDocs, {
        uploadsDir: UPLOADS_DIRECTORY
      });

      const result = await Collections.Document.deleteMany({
        _id: { $in: ids },
        realmId: organizationId
      });

      return res.status(200).json({ purged: result.deletedCount });
    })
  );

  return documentsApi;
}

import { NumberField } from '@microrealestate/commonui/components/formfields/NumberField';
import { Section } from '@microrealestate/commonui/components/formfields/Section';
import { SelectField } from '@microrealestate/commonui/components/formfields/SelectField';
import { SubmitButton } from '@microrealestate/commonui/components/formfields/SubmitButton';
import { SwitchField } from '@microrealestate/commonui/components/formfields/SwitchField';
import { TextAreaField } from '@microrealestate/commonui/components/formfields/TextAreaField';
import { TextField } from '@microrealestate/commonui/components/formfields/TextField';
import { ToggleGroupField } from '@microrealestate/commonui/components/formfields/ToggleGroupField';
import {
  DEFAULT_RENT_DUE,
  DUE_MONTH_COUNTS,
  dueDayChoices,
  LAST_DAY_OF_MONTH,
  RENT_FREQUENCIES,
  RENT_FREQUENCY_LABELS,
  RENT_PAYMENT_TIMING_LABELS,
  RENT_PAYMENT_TIMINGS
} from '@microrealestate/shared';
import { Form, Formik, useFormikContext } from 'formik';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import * as Yup from 'yup';
import { useStore } from '@/providers/StoreProvider';

const rentFrequencies = RENT_FREQUENCIES.filter(
  (frequency) => frequency !== 'hours'
);

const TERM_MONTH = 'term';

const toDueMonthValue = (rentFrequency, dueMonth) => {
  if (dueMonth) return String(dueMonth);
  return rentFrequency === 'years' ? TERM_MONTH : '';
};

function initialDueOf(rentFrequency) {
  const due = DEFAULT_RENT_DUE[rentFrequency];
  return {
    dueDay: due ? String(due.dueDay) : '',
    dueMonth: toDueMonthValue(rentFrequency, due?.dueMonth)
  };
}

const toDueValue = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  return value === LAST_DAY_OF_MONTH ? value : Number(value);
};

const toDueMonth = (value) => (value === TERM_MONTH ? null : toDueValue(value));

const capitalize = (name) => name.charAt(0).toLocaleUpperCase() + name.slice(1);

const dueDayValues = (rentFrequency, dueMonth) =>
  dueDayChoices(rentFrequency, Number(dueMonth) || undefined).map(String);

const optionalInt = (min, max) =>
  Yup.number()
    .transform((value, original) =>
      original === '' || original === TERM_MONTH ? undefined : value
    )
    .integer()
    .min(min)
    .max(max)
    .nullable();

function initValues(lease) {
  const due = lease?.dueDay
    ? {
        dueDay: String(lease.dueDay),
        dueMonth: toDueMonthValue(lease.rentFrequency, lease.dueMonth)
      }
    : initialDueOf(lease?.rentFrequency);
  return {
    name: lease?.name || '',
    description: lease?.description || '',
    numberOfTerms: lease?.numberOfTerms || '',
    rentFrequency: lease?.rentFrequency || '',
    ...due,
    avoidWeekend: lease?.avoidWeekend ?? true,
    paymentTiming: lease?.paymentTiming || 'advance',
    active: lease?.stepperMode ? true : (lease?.active ?? true),
    autoRenew: lease?.autoRenew ?? false,
    usedByTenants: lease?.usedByTenants ?? false
  };
}

function getValidationSchema(newLease, existingLeases) {
  return Yup.object().shape({
    name: Yup.string()
      .notOneOf(
        existingLeases
          .filter(({ _id }) => newLease?._id !== _id)
          .map(({ name }) => name)
      )
      .required(),
    description: Yup.string(),
    numberOfTerms: Yup.number().integer().min(1).required(),
    rentFrequency: Yup.string().required(),
    dueDay: Yup.string().when(
      ['rentFrequency', 'dueMonth'],
      (rentFrequency, dueMonth, schema) => {
        const values = dueDayValues(rentFrequency, dueMonth);
        return values.length ? schema.required().oneOf(values) : schema;
      }
    ),
    dueMonth: Yup.mixed().when('rentFrequency', (rentFrequency) =>
      optionalInt(1, DUE_MONTH_COUNTS[rentFrequency] || 12)
    ),
    avoidWeekend: Yup.boolean(),
    paymentTiming: Yup.string()
      .oneOf([...RENT_PAYMENT_TIMINGS])
      .required(),
    active: Yup.boolean().required(),
    autoRenew: Yup.boolean()
  });
}

export const validate = (newLease, existingLeases) => {
  return getValidationSchema(newLease, existingLeases).validate(
    initValues(newLease)
  );
};

function DueDateFields() {
  const t = useTranslations('common');
  const locale = useLocale();
  const { values, setFieldValue } = useFormikContext();
  const { rentFrequency, paymentTiming, dueDay, dueMonth } = values;

  // biome-ignore lint/correctness/useExhaustiveDependencies: moment's locale follows locale
  const weekdays = useMemo(() => {
    return dueDayChoices('weeks').map((isoDay) => ({
      value: String(isoDay),
      label: capitalize(moment.weekdays(isoDay % 7))
    }));
  }, [locale]);

  const days = useMemo(
    () =>
      dueDayValues(rentFrequency, dueMonth).map((day) =>
        day === LAST_DAY_OF_MONTH
          ? {
              value: day,
              label: t('Last day of the month'),
              className: 'col-span-7 border'
            }
          : { value: day, label: day }
      ),
    [rentFrequency, dueMonth, t]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: moment's locale follows locale
  const months = useMemo(() => {
    if (rentFrequency === 'quarters') {
      return [
        t('1st month of the quarter'),
        t('2nd month of the quarter'),
        t('3rd month of the quarter')
      ].map((label, index) => ({
        id: String(index + 1),
        value: String(index + 1),
        label
      }));
    }
    return [
      { id: TERM_MONTH, value: TERM_MONTH, label: t('Month the term starts') },
      ...moment.months().map((name, index) => ({
        id: String(index + 1),
        value: String(index + 1),
        label: capitalize(name)
      }))
    ];
  }, [locale, rentFrequency, t]);

  if (!dueDayChoices(rentFrequency).length) {
    return (
      <p className="text-sm text-muted-foreground">
        {!rentFrequency
          ? t('Choose the rent frequency to set the due date.')
          : paymentTiming === 'arrears'
            ? t('The rent is due at the end of each period.')
            : t('The rent is due at the start of each period.')}
      </p>
    );
  }

  return (
    <div key={rentFrequency} className="space-y-4">
      {DUE_MONTH_COUNTS[rentFrequency] ? (
        <SelectField
          label={t('Month the rent is due')}
          name="dueMonth"
          values={months}
          onChange={({ target: { value } }) => {
            if (!dueDayValues(rentFrequency, value).includes(dueDay)) {
              setFieldValue('dueDay', LAST_DAY_OF_MONTH);
            }
          }}
        />
      ) : null}
      <div>
        <ToggleGroupField
          name="dueDay"
          label={
            rentFrequency === 'weeks'
              ? t('Day of the week the rent is due')
              : t('Day of the month the rent is due')
          }
          options={rentFrequency === 'weeks' ? weekdays : days}
          className={
            rentFrequency === 'weeks'
              ? 'grid w-full grid-cols-2 gap-1'
              : 'grid w-full grid-cols-7 gap-1'
          }
          itemClassName="h-10 lg:h-8"
        />
      </div>
      {rentFrequency !== 'weeks' ? (
        <SwitchField label={t('No due date on weekends')} name="avoidWeekend" />
      ) : null}
    </div>
  );
}

const LeaseForm = ({ onSubmit }) => {
  const t = useTranslations('common');
  const store = useStore();

  const validationSchema = useMemo(
    () => getValidationSchema(store.lease.selected, store.lease.items),
    [store.lease.selected, store.lease.items]
  );

  const initialValues = useMemo(() => {
    return initValues(store.lease.selected);
  }, [store.lease.selected]);

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={({
        usedByTenants: _usedByTenants,
        dueDay,
        dueMonth,
        ...leasePart
      }) => {
        const hasDueDay = dueDayChoices(leasePart.rentFrequency).length > 0;
        const hasDueMonth = !!DUE_MONTH_COUNTS[leasePart.rentFrequency];
        const day = hasDueDay ? toDueValue(dueDay) : null;
        return onSubmit({
          ...leasePart,
          dueDay: day,
          dueMonth: hasDueMonth && day ? toDueMonth(dueMonth) : null
        });
      }}
    >
      {({ values, setFieldValue }) => {
        return (
          <Form autoComplete="off">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
              <div className="min-w-0">
                <Section
                  label={t('Contract information')}
                  visible={!store.lease.selected?.stepperMode}
                >
                  <TextField label={t('Name')} name="name" />
                  <TextAreaField
                    label={t('Description')}
                    name="description"
                    rows={2}
                  />
                  <SelectField
                    label={t('Rent frequency')}
                    name="rentFrequency"
                    onChange={({ target: { value } }) => {
                      const { dueDay, dueMonth } = initialDueOf(value);
                      setFieldValue('dueDay', dueDay);
                      setFieldValue('dueMonth', dueMonth);
                    }}
                    values={rentFrequencies.map((frequency) => ({
                      id: frequency,
                      label: t(RENT_FREQUENCY_LABELS[frequency]),
                      value: frequency
                    }))}
                    disabled={values.usedByTenants}
                  />
                  <NumberField
                    label={t('Lease length (number of rent payments)')}
                    name="numberOfTerms"
                    disabled={values.usedByTenants}
                  />
                  <SwitchField
                    label={t('Automatic renewal')}
                    name="autoRenew"
                  />
                </Section>
              </div>
              <div className="min-w-0 space-y-5 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                <SelectField
                  label={t('Rent paid')}
                  name="paymentTiming"
                  disabled={values.usedByTenants}
                  values={RENT_PAYMENT_TIMINGS.map((timing) => ({
                    id: timing,
                    label: t(RENT_PAYMENT_TIMING_LABELS[timing]),
                    value: timing
                  }))}
                />
                <DueDateFields />
              </div>
            </div>
            <div className="mt-6">
              <SubmitButton label={t('Save')} />
            </div>
          </Form>
        );
      }}
    </Formik>
  );
};

export default observer(LeaseForm);

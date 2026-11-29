import type { FormErrorMessage } from '../../config/yupConfig';
import '../../config/yupConfig';
import { useField, useFormikContext } from 'formik';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export default function useFormError({ name } = { name: '' }) {
  const {
    isValid: isFormValid,
    submitCount,
    getFieldMeta
  } = useFormikContext();
  const t = useTranslations('common');
  const [_input, meta, _helpers] = useField(name);

  const hasError = useMemo(() => {
    let hasError =
      meta.touched && meta.value !== meta.initialValue && !!meta.error;

    if (submitCount > 0) {
      const fieldMeta = getFieldMeta(name);
      hasError = !isFormValid && !!fieldMeta.error;
    }
    return hasError;
  }, [meta, isFormValid, submitCount, getFieldMeta, name]);

  const errorMessage = useMemo(() => {
    if (!hasError) {
      return '';
    }

    if (typeof meta.error === 'string') {
      return t(meta.error || 'Invalid field');
    }

    const message = meta.error as unknown as FormErrorMessage | undefined;
    if (message && typeof message === 'object' && 'key' in message) {
      return t(message.key, message.values as Record<string, string>);
    }

    return t('Invalid field');
  }, [hasError, meta.error, t]);

  return { errorMessage, hasError };
}

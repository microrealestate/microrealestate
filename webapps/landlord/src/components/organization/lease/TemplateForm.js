import { Button } from '@microrealestate/commonui/components/ui/button';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { useStore } from '@/providers/StoreProvider';
import ContractDocuments from './ContractDocuments';

export default function TemplateForm({ onSubmit }) {
  const store = useStore();
  const t = useTranslations('common');

  const handleNext = useCallback(() => {
    onSubmit();
  }, [onSubmit]);

  return (
    <>
      <ContractDocuments />
      {store.lease?.selected.stepperMode ? (
        <Button onClick={handleNext}>{t('Save')}</Button>
      ) : null}
    </>
  );
}

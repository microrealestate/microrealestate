import { Section } from '@microrealestate/commonui/components/formfields/Section';
import { Button } from '@microrealestate/commonui/components/ui/button';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { useStore } from '@/providers/StoreProvider';
import FilesToCollect from '../FilesToCollect';
import WrittenDocuments from '../WrittenDocuments';

export default function DocumentsForm({ onSubmit, readOnly }) {
  const t = useTranslations('common');
  const store = useStore();

  const handleNext = useCallback(() => {
    onSubmit();
  }, [onSubmit]);

  return (
    <>
      <Section
        label={t('Written documents')}
        description={t(
          'Documents you write in the editor, from a blank page or one of your templates.'
        )}
      >
        <WrittenDocuments disabled={!!readOnly} />
      </Section>

      <Section label={t('Supporting documents')}>
        <FilesToCollect disabled={!!readOnly} />
      </Section>

      {store.tenant.selected.stepperMode && (
        <Button onClick={handleNext}>{t('Save')}</Button>
      )}
    </>
  );
}

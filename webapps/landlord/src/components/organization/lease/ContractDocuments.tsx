import { Section } from '@microrealestate/commonui/components/formfields/Section';
import { Button } from '@microrealestate/commonui/components/ui/button';
import { Card } from '@microrealestate/commonui/components/ui/card';
import { toast } from '@microrealestate/commonui/components/ui/sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import type { TemplateType } from '@microrealestate/shared';
import { flowResult } from 'mobx';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { LuCirclePlus, LuTrash } from 'react-icons/lu';
import { useMediaQuery } from 'usehooks-ts';
import { useStore } from '@/providers/StoreProvider';
import ConfirmDialog from '../../ConfirmDialog';
import RichTextEditorDialog from '../../RichTextEditor/RichTextEditorDialog';
import FileDescriptorDialog from './FileDescriptorDialog';

type TemplateListProps = {
  templates: TemplateType[];
  onOpen: (template: TemplateType) => void;
  onDelete: (template: TemplateType) => void;
};

function linkToLease(relatesTo: string[] = [], leaseId?: string) {
  if (!leaseId || relatesTo.includes(leaseId)) {
    return relatesTo;
  }
  return [...relatesTo, leaseId];
}

function useRequirementLabel() {
  const t = useTranslations('common');
  return (template: TemplateType) => {
    if (template.required) {
      return t('Required');
    }
    if (template.requiredOnceContractTerminated) {
      return t('Required when the lease ends');
    }
    return t('Optional');
  };
}

function DeleteButton({
  template,
  onDelete
}: {
  template: TemplateType;
  onDelete: (template: TemplateType) => void;
}) {
  const t = useTranslations('common');
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t('Delete {name}', { name: template.name })}
      onClick={(event) => {
        event.stopPropagation();
        onDelete(template);
      }}
    >
      <LuTrash className="size-4" />
    </Button>
  );
}

function TemplateName({
  template,
  onOpen
}: {
  template: TemplateType;
  onOpen: (template: TemplateType) => void;
}) {
  return (
    <button
      type="button"
      className="max-w-full text-left text-base font-semibold text-foreground wrap-break-word hover:underline"
      onClick={(event) => {
        event.stopPropagation();
        onOpen(template);
      }}
    >
      {template.name}
    </button>
  );
}

function TextTemplateTable({ templates, onOpen, onDelete }: TemplateListProps) {
  const t = useTranslations('common');
  return (
    <Card className="overflow-clip p-0">
      <Table className="w-full table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t('Document')}</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">{t('Actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template) => (
            <TableRow
              key={template._id}
              className="cursor-pointer"
              onClick={() => onOpen(template)}
            >
              <TableCell>
                <TemplateName template={template} onOpen={onOpen} />
              </TableCell>
              <TableCell className="py-2 pr-2 text-right">
                <DeleteButton template={template} onDelete={onDelete} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function TextTemplateCardList({
  templates,
  onOpen,
  onDelete
}: TemplateListProps) {
  return (
    <div className="space-y-2">
      {templates.map((template) => (
        <Card
          key={template._id}
          className="flex cursor-pointer items-center gap-3 p-3 active:bg-accent"
          onClick={() => onOpen(template)}
        >
          <div className="min-w-0 flex-1">
            <TemplateName template={template} onOpen={onOpen} />
          </div>
          <DeleteButton template={template} onDelete={onDelete} />
        </Card>
      ))}
    </div>
  );
}

function FileDescriptorTable({
  templates,
  onOpen,
  onDelete
}: TemplateListProps) {
  const t = useTranslations('common');
  const requirementLabel = useRequirementLabel();
  return (
    <Card className="overflow-clip p-0">
      <Table className="w-full table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t('Document')}</TableHead>
            <TableHead className="w-52">{t('The document is')}</TableHead>
            <TableHead className="w-28">{t('Expiry date')}</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">{t('Actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template) => (
            <TableRow
              key={template._id}
              className="cursor-pointer"
              onClick={() => onOpen(template)}
            >
              <TableCell>
                <TemplateName template={template} onOpen={onOpen} />
                {template.description ? (
                  <p className="text-sm text-muted-foreground wrap-break-word">
                    {template.description}
                  </p>
                ) : null}
              </TableCell>
              <TableCell>{requirementLabel(template)}</TableCell>
              <TableCell className="text-muted-foreground">
                {template.hasExpiryDate ? t('Yes') : t('No')}
              </TableCell>
              <TableCell className="py-2 pr-2 text-right">
                <DeleteButton template={template} onDelete={onDelete} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function FileDescriptorCardList({
  templates,
  onOpen,
  onDelete
}: TemplateListProps) {
  const t = useTranslations('common');
  const requirementLabel = useRequirementLabel();
  return (
    <div className="space-y-2">
      {templates.map((template) => (
        <Card
          key={template._id}
          className="flex cursor-pointer items-center gap-3 p-3 active:bg-accent"
          onClick={() => onOpen(template)}
        >
          <div className="min-w-0 flex-1 text-sm text-muted-foreground">
            <TemplateName template={template} onOpen={onOpen} />
            {template.description ? (
              <p className="wrap-break-word">{template.description}</p>
            ) : null}
            <div className="flex flex-wrap gap-x-3">
              <span>{requirementLabel(template)}</span>
              {template.hasExpiryDate ? (
                <span>{t('Expiry date required')}</span>
              ) : null}
            </div>
          </div>
          <DeleteButton template={template} onDelete={onDelete} />
        </Card>
      ))}
    </div>
  );
}

function ContractDocuments() {
  const t = useTranslations('common');
  const store = useStore();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [openConfirmRemoveTemplate, setOpenConfirmRemoveTemplate] =
    useState(false);
  const [selectedTemplateToRemove, setSelectedTemplateToRemove] =
    useState<TemplateType>();
  const [openTemplate, setOpenTemplate] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<Partial<TemplateType>>();
  const [openFileDescriptor, setOpenFileDescriptor] = useState(false);
  const [selectedFileDescriptor, setSelectedFileDescriptor] =
    useState<Partial<TemplateType>>();
  const leaseId = store.lease.selected?._id;

  const leaseTemplates = store.template.items.filter(
    ({ relatesTo = [] }) => !!leaseId && relatesTo.includes(leaseId)
  );
  const textTemplates = leaseTemplates.filter(({ type }) => type === 'text');
  const fileDescriptors = leaseTemplates.filter(
    ({ type }) => type === 'fileDescriptor'
  );

  const handleLoadTemplate = useCallback(async () => {
    if (!selectedTemplate?._id) {
      return '';
    }
    store.template.setSelected(
      store.template.items.find(({ _id }) => _id === selectedTemplate._id) ?? {}
    );
    return store.template.selected.contents;
  }, [selectedTemplate?._id, store.template]);

  const onSaveTemplate = useCallback(
    async (template: Partial<TemplateType>) => {
      const isCreate = !template._id;
      const { status, data } = isCreate
        ? await flowResult(store.template.create(template))
        : await flowResult(store.template.update(template));
      if (status !== 200 || !data) {
        toast.error(t('The template could not be saved'));
        return false;
      }
      if (isCreate) {
        if (data.type === 'text' && selectedTemplate) {
          selectedTemplate._id = data._id;
        } else if (data.type === 'fileDescriptor' && selectedFileDescriptor) {
          selectedFileDescriptor._id = data._id;
        }
      }
      return true;
    },
    [selectedFileDescriptor, selectedTemplate, store.template, t]
  );

  const handleSaveTextTemplate = useCallback(
    async (title: string, contents: TemplateType['contents'], html: string) => {
      const existing = store.template.items.find(
        ({ _id }) => _id === selectedTemplate?._id
      );
      await onSaveTemplate({
        _id: selectedTemplate?._id,
        name: title,
        type: 'text',
        contents,
        html,
        relatesTo: linkToLease(existing?.relatesTo, leaseId)
      });
    },
    [onSaveTemplate, selectedTemplate?._id, store.template.items, leaseId]
  );

  const handleSaveFileDescriptor = useCallback(
    async (template: Partial<TemplateType>) => {
      return onSaveTemplate({
        ...template,
        _id: selectedFileDescriptor?._id,
        type: 'fileDescriptor',
        relatesTo: linkToLease(template.relatesTo, leaseId)
      });
    },
    [onSaveTemplate, selectedFileDescriptor?._id, leaseId]
  );

  const handleConfirmDeleteTemplate = useCallback(async () => {
    if (!selectedTemplateToRemove) {
      return;
    }

    const relatesTo = selectedTemplateToRemove.relatesTo || [];
    const { status } =
      relatesTo.length <= 1
        ? await flowResult(
            store.template.delete([selectedTemplateToRemove._id])
          )
        : await flowResult(
            store.template.update({
              ...selectedTemplateToRemove,
              relatesTo: relatesTo.filter((_id) => _id !== leaseId)
            })
          );
    if (status !== 200) {
      toast.error(t('The template could not be removed'));
    }
  }, [selectedTemplateToRemove, store.template, leaseId, t]);

  const handleDeleteTemplate = (template: TemplateType) => {
    setSelectedTemplateToRemove(template);
    setOpenConfirmRemoveTemplate(true);
  };

  const handleOpenTextTemplate = (template: Partial<TemplateType>) => {
    setSelectedTemplate(template);
    setOpenTemplate(true);
  };

  const handleOpenFileDescriptor = (template: Partial<TemplateType>) => {
    setSelectedFileDescriptor(template);
    setOpenFileDescriptor(true);
  };

  const textTemplateProps = {
    templates: textTemplates,
    onOpen: handleOpenTextTemplate,
    onDelete: handleDeleteTemplate
  };
  const fileDescriptorProps = {
    templates: fileDescriptors,
    onOpen: handleOpenFileDescriptor,
    onDelete: handleDeleteTemplate
  };

  return (
    <>
      <Section
        label={t('Written documents')}
        description={t(
          "Write your templates, for example a lease or an inventory report. For each tenant on this contract, the document automatically includes the tenant's name, rent and other details."
        )}
      >
        <div className="space-y-4">
          <Button
            variant="outline"
            onClick={() => handleOpenTextTemplate({})}
            className="gap-2"
          >
            <LuCirclePlus className="size-4" />
            {t('Document to write')}
          </Button>
          {textTemplates.length ? (
            isDesktop ? (
              <TextTemplateTable {...textTemplateProps} />
            ) : (
              <TextTemplateCardList {...textTemplateProps} />
            )
          ) : null}
        </div>
      </Section>

      <Section
        label={t('Supporting documents')}
        description={t(
          'List the documents to collect from each tenant on this contract, for example an ID card, a proof of income or a proof of home insurance.'
        )}
      >
        <div className="space-y-4">
          <Button
            variant="outline"
            onClick={() => handleOpenFileDescriptor({})}
            className="gap-2"
          >
            <LuCirclePlus className="size-4" />
            {t('Document to provide')}
          </Button>
          {fileDescriptors.length ? (
            isDesktop ? (
              <FileDescriptorTable {...fileDescriptorProps} />
            ) : (
              <FileDescriptorCardList {...fileDescriptorProps} />
            )
          ) : null}
        </div>
      </Section>

      <RichTextEditorDialog
        open={openTemplate}
        setOpen={setOpenTemplate}
        onLoad={handleLoadTemplate}
        onSave={handleSaveTextTemplate}
        title={selectedTemplate?.name}
        fields={store.template.fields}
        editable
        readOnlyReason={undefined}
      />
      <FileDescriptorDialog
        open={openFileDescriptor}
        setOpen={setOpenFileDescriptor}
        data={selectedFileDescriptor}
        onSave={handleSaveFileDescriptor}
      />
      <ConfirmDialog
        title={t('Are you sure to remove this template document?')}
        subTitle={selectedTemplateToRemove?.name}
        open={openConfirmRemoveTemplate}
        setOpen={setOpenConfirmRemoveTemplate}
        data={selectedTemplateToRemove}
        onConfirm={handleConfirmDeleteTemplate}
      />
    </>
  );
}

export default observer(ContractDocuments);

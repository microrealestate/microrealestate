import BlankDocumentIllustration from '@microrealestate/commonui/components/illustrations/BlankDocumentIllustration';
import CalendarDocumentIllustration from '@microrealestate/commonui/components/illustrations/CalendarDocumentIllustration';
import ChecklistDocumentIllustration from '@microrealestate/commonui/components/illustrations/ChecklistDocumentIllustration';
import EnvelopeDocumentIllustration from '@microrealestate/commonui/components/illustrations/EnvelopeDocumentIllustration';
import HouseDocumentIllustration from '@microrealestate/commonui/components/illustrations/HouseDocumentIllustration';
import KeysDocumentIllustration from '@microrealestate/commonui/components/illustrations/KeysDocumentIllustration';
import MagnifierDocumentIllustration from '@microrealestate/commonui/components/illustrations/MagnifierDocumentIllustration';
import ReceiptDocumentIllustration from '@microrealestate/commonui/components/illustrations/ReceiptDocumentIllustration';
import ShieldDocumentIllustration from '@microrealestate/commonui/components/illustrations/ShieldDocumentIllustration';
import TermsDocumentIllustration from '@microrealestate/commonui/components/illustrations/TermsDocumentIllustration';
import { Button } from '@microrealestate/commonui/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from '@microrealestate/commonui/components/ui/card';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle
} from '@microrealestate/commonui/components/ui/drawer';
import { toast } from '@microrealestate/commonui/components/ui/sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import type { DocumentType, TemplateType } from '@microrealestate/shared';
import { flowResult } from 'mobx';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { LuCirclePlus, LuTrash } from 'react-icons/lu';
import { useMediaQuery } from 'usehooks-ts';
import { useStore } from '@/providers/StoreProvider';
import ConfirmDialog from '../ConfirmDialog';
import Loading from '../Loading';
import RichTextEditorDialog from '../RichTextEditor/RichTextEditorDialog';

const TEMPLATE_ILLUSTRATIONS = [
  TermsDocumentIllustration,
  KeysDocumentIllustration,
  ChecklistDocumentIllustration,
  EnvelopeDocumentIllustration,
  ReceiptDocumentIllustration,
  CalendarDocumentIllustration,
  MagnifierDocumentIllustration,
  HouseDocumentIllustration,
  ShieldDocumentIllustration
];

type WrittenDocumentRow = {
  doc: DocumentType;
  edited: string;
};

type WrittenDocumentListProps = {
  rows: WrittenDocumentRow[];
  disabled: boolean;
  onOpen: (doc: DocumentType) => void;
  onDelete: (doc: DocumentType) => void;
};

function DeleteButton({
  doc,
  onDelete
}: {
  doc: DocumentType;
  onDelete: (doc: DocumentType) => void;
}) {
  const t = useTranslations('common');
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t('Delete {name}', { name: doc.name })}
      onClick={(event) => {
        event.stopPropagation();
        onDelete(doc);
      }}
    >
      <LuTrash className="size-4" />
    </Button>
  );
}

function WrittenDocumentTable({
  rows,
  disabled,
  onOpen,
  onDelete
}: WrittenDocumentListProps) {
  const t = useTranslations('common');
  return (
    <Card className="overflow-clip p-0">
      <Table className="w-full table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t('Document')}</TableHead>
            <TableHead className="w-28">{t('Edited')}</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">{t('Actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ doc, edited }) => (
            <TableRow
              key={doc._id}
              className="cursor-pointer"
              onClick={() => onOpen(doc)}
            >
              <TableCell>
                <button
                  type="button"
                  className="max-w-full text-left text-base font-semibold wrap-break-word hover:underline"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(doc);
                  }}
                >
                  {doc.name}
                </button>
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {edited}
              </TableCell>
              <TableCell className="py-2 pr-2 text-right">
                {disabled ? null : (
                  <DeleteButton doc={doc} onDelete={onDelete} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function WrittenDocumentCardList({
  rows,
  disabled,
  onOpen,
  onDelete
}: WrittenDocumentListProps) {
  const t = useTranslations('common');
  return (
    <div className="space-y-2">
      {rows.map(({ doc, edited }) => (
        <Card
          key={doc._id}
          className="flex cursor-pointer items-center gap-3 p-3 active:bg-accent"
          onClick={() => onOpen(doc)}
        >
          <div className="min-w-0 flex-1 text-sm text-muted-foreground">
            <button
              type="button"
              className="max-w-full text-left text-base font-semibold text-foreground wrap-break-word"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(doc);
              }}
            >
              {doc.name}
            </button>
            <p>{t('Edited {date}', { date: edited })}</p>
          </div>
          {disabled ? null : <DeleteButton doc={doc} onDelete={onDelete} />}
        </Card>
      ))}
    </div>
  );
}

function WrittenDocuments({ disabled }: { disabled: boolean }) {
  const store = useStore();
  const t = useTranslations('common');
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [creatingDocument, setCreatingDocument] = useState(false);
  const [openDocumentCreatorDialog, setOpenDocumentCreatorDialog] =
    useState(false);
  const [openDocumentToRemoveDialog, setOpenDocumentToRemoveDialog] =
    useState(false);
  const [selectedDocumentToRemove, setSelectedDocumentToRemove] =
    useState<DocumentType>();
  const [openTextDocumentDialog, setOpenTextDocumentDialog] = useState(false);
  const [selectedTextDocument, setSelectedTextDocument] =
    useState<DocumentType>();
  const tenant = store.tenant.selected;

  const templates = store.template.items.filter(
    ({ type, relatesTo = [] }) =>
      type === 'text' && !!tenant.leaseId && relatesTo.includes(tenant.leaseId)
  );
  const menuItems = [
    {
      key: 'blank',
      label: t('Blank document'),
      illustration: <BlankDocumentIllustration />,
      value: {}
    },
    ...templates.map((template, index) => {
      const Scene =
        TEMPLATE_ILLUSTRATIONS[index % TEMPLATE_ILLUSTRATIONS.length];
      return {
        key: template._id,
        label: template.name,
        illustration: <Scene />,
        value: template
      };
    })
  ];

  const rows = store.document.items
    .filter(
      ({ relatesTo, type }) =>
        type === 'text' &&
        !!tenant._id &&
        relatesTo?.tenants?.includes(tenant._id)
    )
    .map((doc) => ({
      doc,
      edited: moment(doc.updatedDate).format('L')
    }));

  const handleClickEdit = (doc: DocumentType) => {
    setSelectedTextDocument(doc);
    setOpenTextDocumentDialog(true);
  };

  const handleClickDelete = (doc: DocumentType) => {
    setSelectedDocumentToRemove(doc);
    setOpenDocumentToRemoveDialog(true);
  };

  const handleClickAddText = async (template: Partial<TemplateType>) => {
    let response: { status: number; data?: DocumentType };
    try {
      setCreatingDocument(true);
      response = await flowResult(
        store.document.create({
          name: template.name || t('Untitled document'),
          type: 'text',
          templateId: template._id,
          tenantId: tenant._id,
          leaseId: tenant.leaseId
        })
      );
      if (response.status !== 200) {
        return console.error(response.status);
      }
    } finally {
      setCreatingDocument(false);
    }
    if (response.data) {
      setSelectedTextDocument(response.data);
      setOpenDocumentCreatorDialog(false);
      setOpenTextDocumentDialog(true);
    }
  };

  const handleLoadTextDocument = useCallback(async () => {
    if (!selectedTextDocument?._id) {
      toast.error(t('Something went wrong'));
      return '';
    }
    return selectedTextDocument.contents;
  }, [t, selectedTextDocument]);

  const handleSaveTextDocument = async (
    title: string,
    contents: DocumentType['contents'],
    html: string
  ) => {
    const { status } = await flowResult(
      store.document.update({
        ...selectedTextDocument,
        name: title,
        contents,
        html
      })
    );
    if (status !== 200) {
      toast.error(t('Something went wrong'));
    }
  };

  const handleDeleteDocument = async () => {
    if (!selectedDocumentToRemove) {
      return;
    }
    const { status } = await flowResult(
      store.document.delete([selectedDocumentToRemove._id])
    );
    if (status !== 200) {
      return toast.error(t('Something went wrong'));
    }
  };

  const readOnlyReason = !disabled
    ? undefined
    : tenant.terminated
      ? t(
          'This lease is terminated. Use Edit on the tenant page to change this document.'
        )
      : t(
          'This tenant has a signed lease. Use Edit on the tenant page to change this document.'
        );

  const listProps = {
    rows,
    disabled,
    onOpen: handleClickEdit,
    onDelete: handleClickDelete
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpenDocumentCreatorDialog(true)}
        disabled={disabled}
        className="gap-2"
      >
        <LuCirclePlus className="size-4" />
        {t('Create a document')}
      </Button>

      {rows.length ? (
        isDesktop ? (
          <WrittenDocumentTable {...listProps} />
        ) : (
          <WrittenDocumentCardList {...listProps} />
        )
      ) : null}

      <Drawer
        open={openDocumentCreatorDialog}
        onOpenChange={
          creatingDocument ? undefined : setOpenDocumentCreatorDialog
        }
        dismissible={!creatingDocument}
      >
        <DrawerContent fullScreen hideHandle={creatingDocument}>
          <DrawerHeader className="flex flex-row items-center justify-between p-4">
            <DrawerTitle>{t('Create a document')}</DrawerTitle>
            <Button
              variant="secondary"
              onClick={() => setOpenDocumentCreatorDialog(false)}
            >
              {t('Close')}
            </Button>
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {menuItems.map((item) => (
                <Card
                  key={item.key}
                  onClick={() => handleClickAddText(item.value)}
                  className="w-full cursor-pointer"
                >
                  <CardHeader>
                    <CardTitle className="min-h-12">
                      <Button
                        variant="link"
                        className="h-auto p-0 text-left text-xl wrap-break-word whitespace-normal"
                      >
                        {item.label}
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>{item.illustration}</CardContent>
                </Card>
              ))}
            </div>
          </div>
          {creatingDocument ? (
            <Loading
              fullScreen={false}
              className="absolute inset-0 bg-secondary/50"
            />
          ) : null}
        </DrawerContent>
      </Drawer>

      <RichTextEditorDialog
        open={openTextDocumentDialog}
        setOpen={setOpenTextDocumentDialog}
        onLoad={handleLoadTextDocument}
        onSave={handleSaveTextDocument}
        title={selectedTextDocument?.name}
        fields={[]}
        editable={!disabled}
        readOnlyReason={readOnlyReason}
      />

      <ConfirmDialog
        title={t('Are you sure to remove this document?')}
        subTitle={selectedDocumentToRemove?.name}
        open={openDocumentToRemoveDialog}
        setOpen={setOpenDocumentToRemoveDialog}
        data={selectedDocumentToRemove}
        onConfirm={handleDeleteDocument}
      />
    </>
  );
}

export default observer(WrittenDocuments);

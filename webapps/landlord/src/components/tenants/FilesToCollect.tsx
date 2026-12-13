import { toast } from '@microrealestate/commonui/components/ui/sonner';
import type { DocumentType, TemplateType } from '@microrealestate/shared';
import { flowResult } from 'mobx';
import { observer } from 'mobx-react-lite';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { useStore } from '@/providers/StoreProvider';
import { downloadDocument } from '@/utils/fetch';
import ConfirmDialog from '../ConfirmDialog';
import DocumentViewerDialog from '../DocumentViewer/DocumentViewerDialog';
import SearchFilterBar, {
  type SearchFilter,
  type SearchSelection,
  selectedValues
} from '../SearchFilterBar';
import UploadDialog from '../UploadDialog';
import FileDetailsDrawer from './FileDetailsDrawer';
import FileList from './FileList';
import {
  FILE_STATUSES,
  type FileRow,
  fileStatus,
  STATUSES_TO_FIX,
  useFileStatusLabels
} from './FileStatus';

type UploadedDocument = {
  template: TemplateType;
  name?: string;
  description?: string;
  mimeType?: string;
  expiryDate?: string;
  url?: string;
};

function matchesSearch(row: FileRow, selection: SearchSelection, text: string) {
  const statuses = selectedValues(selection, 'filter.status');
  const required = selectedValues(selection, 'filter.required');
  return (
    (!statuses.length || statuses.includes(row.status)) &&
    (!required.length ||
      required.includes(row.required ? 'required' : 'optional')) &&
    row.template.name.toLowerCase().includes(text.toLowerCase())
  );
}

function FilesToCollect({ disabled }: { disabled: boolean }) {
  const t = useTranslations('common');
  const store = useStore();
  const statusLabels = useFileStatusLabels();
  const tenant = store.tenant.selected;

  const [search, setSearch] = useState<{
    selection: SearchSelection;
    text: string;
  }>({ selection: {}, text: '' });
  const [openTemplateId, setOpenTemplateId] = useState<string>();

  const [openUploadDialog, setOpenUploadDialog] = useState(false);
  const [templateToUpload, setTemplateToUpload] = useState<TemplateType>();
  const [openViewer, setOpenViewer] = useState(false);
  const [fileToView, setFileToView] = useState<{
    url: string;
    title: string;
    mimeType?: string;
  }>();
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [docToDelete, setDocToDelete] = useState<DocumentType>();

  const today = moment().startOf('day');
  const fileDocuments = store.document.items.filter(
    (doc) =>
      doc.type === 'file' &&
      !!tenant._id &&
      doc.relatesTo?.tenants?.includes(tenant._id)
  );
  const rows: FileRow[] = store.template.items
    .filter(
      (template) =>
        template.type === 'fileDescriptor' &&
        !!tenant.leaseId &&
        template.relatesTo?.includes(tenant.leaseId) &&
        (tenant.terminated || !template.requiredOnceContractTerminated)
    )
    .map((template) => {
      const versions = fileDocuments
        .filter((doc) => doc.relatesTo?.template === template._id)
        .sort((a, b) => b._id.localeCompare(a._id));
      const required =
        template.required ||
        (!!tenant.terminated && template.requiredOnceContractTerminated);
      return {
        template,
        versions,
        required,
        status: fileStatus(required, versions[0], today)
      };
    })
    .sort(
      (a, b) =>
        FILE_STATUSES.indexOf(a.status) - FILE_STATUSES.indexOf(b.status)
    );
  const shownRows = rows.filter((row) =>
    matchesSearch(row, search.selection, search.text)
  );
  const requiredRows = rows.filter((row) => row.required);
  const countRequired = (statuses: string[]) =>
    requiredRows.filter((row) => statuses.includes(row.status)).length;

  const filters = useMemo<SearchFilter[]>(
    () => [
      {
        id: 'filter.status',
        label: t('Status'),
        values: FILE_STATUSES.map((status) => ({
          id: status,
          label: statusLabels[status]
        }))
      },
      {
        id: 'filter.required',
        label: t('Required'),
        values: [
          { id: 'required', label: t('Required') },
          { id: 'optional', label: t('Optional') }
        ]
      }
    ],
    [t, statusLabels]
  );

  const handleSearch = useCallback(
    (selection: SearchSelection, text: string) =>
      setSearch({ selection, text }),
    []
  );

  const handleView = useCallback(
    (doc: DocumentType) => {
      const mimeType = doc.mimeType || '';
      if (mimeType.includes('image/') || mimeType.includes('application/pdf')) {
        setFileToView({
          url: `/documents/${doc._id}`,
          title: doc.name,
          mimeType: doc.mimeType
        });
        setOpenViewer(true);
        return;
      }
      downloadDocument({
        endpoint: `/documents/${doc._id}`,
        documentName: doc.name
      }).catch(() => {
        toast.error(t('Cannot download document'));
      });
    },
    [t]
  );

  const handleSaveDocument = async (doc: UploadedDocument) => {
    const { status } = await flowResult(
      store.document.create({
        tenantId: tenant._id,
        leaseId: tenant.leaseId,
        templateId: doc.template._id,
        type: 'file',
        name: doc.name || t('Untitled document'),
        description: doc.description || '',
        mimeType: doc.mimeType || '',
        expiryDate: doc.expiryDate || '',
        url: doc.url || ''
      })
    );
    if (status !== 200) {
      throw new Error('Failed to save document');
    }
  };

  const handleDeleteDocument = async (doc?: DocumentType) => {
    if (!doc) {
      return;
    }
    const { status } = await flowResult(store.document.delete([doc._id]));
    if (status !== 200) {
      toast.error(t('Something went wrong'));
    }
  };

  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('This lease requires no supporting document.')}
      </p>
    );
  }

  return (
    <>
      {requiredRows.length ? (
        <p className="text-sm text-muted-foreground">
          {t(
            '{total, plural, one {# required document} other {# required documents}}: {valid} valid, {toFix} to fix',
            {
              total: requiredRows.length,
              valid: countRequired(['valid']),
              toFix: countRequired(STATUSES_TO_FIX)
            }
          )}
        </p>
      ) : null}

      <SearchFilterBar
        placeholder={t('Search a document')}
        filters={filters}
        onSearch={handleSearch}
      />

      {shownRows.length ? (
        <FileList
          rows={shownRows}
          onOpen={(row) => setOpenTemplateId(row.template._id)}
          onView={handleView}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          {t(
            'No document matches your search. Change the search text or the filters.'
          )}
        </p>
      )}

      <FileDetailsDrawer
        row={rows.find((row) => row.template._id === openTemplateId)}
        open={!!openTemplateId}
        onOpenChange={(open) => !open && setOpenTemplateId(undefined)}
        disabled={disabled}
        onView={handleView}
        onDelete={(doc) => {
          setDocToDelete(doc);
          setOpenDeleteDialog(true);
        }}
        onUpload={(row) => {
          setTemplateToUpload(row.template);
          setOpenUploadDialog(true);
        }}
      />

      <UploadDialog
        open={openUploadDialog}
        setOpen={setOpenUploadDialog}
        data={templateToUpload}
        onSave={handleSaveDocument}
      />

      <DocumentViewerDialog
        open={openViewer}
        setOpen={setOpenViewer}
        serverFile={fileToView}
      />

      <ConfirmDialog
        title={t('Are you sure to remove this document?')}
        subTitle={docToDelete?.name}
        open={openDeleteDialog}
        setOpen={setOpenDeleteDialog}
        data={docToDelete}
        onConfirm={handleDeleteDocument}
      />
    </>
  );
}

export default observer(FilesToCollect);

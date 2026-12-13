import { Button } from '@microrealestate/commonui/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle
} from '@microrealestate/commonui/components/ui/drawer';
import type { DocumentType } from '@microrealestate/shared';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LuCloudUpload, LuEye, LuTrash, LuX } from 'react-icons/lu';
import DrawerActionBar from '../DrawerActionBar';
import { type FileRow, FileStatusBadge } from './FileStatus';

function statusText(t: ReturnType<typeof useTranslations>, row: FileRow) {
  const current = row.versions[0];
  const date = moment(current?.createdDate).format('L');
  switch (row.status) {
    case 'missing':
    case 'none':
      return t('No document received yet.');
    case 'expired':
      return t('Expired on {date}.', {
        date: moment(current?.expiryDate).format('L')
      });
    case 'expiring':
      return t('This document will expire {relativeDate}', {
        relativeDate: moment(current?.expiryDate).fromNow()
      });
    case 'valid':
      return t('Uploaded on {date}.', { date });
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 px-3 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function History({
  versions,
  disabled,
  onView,
  onDelete
}: {
  versions: DocumentType[];
  disabled: boolean;
  onView: (doc: DocumentType) => void;
  onDelete: (doc: DocumentType) => void;
}) {
  const t = useTranslations('common');

  return (
    <ol className="divide-y rounded-lg border">
      {versions.map((doc) => {
        return (
          <li key={doc._id} className="flex items-center gap-2 py-2 pr-1 pl-3">
            <div className="min-w-0 flex-1 space-y-0.5 text-sm">
              <p className="font-semibold wrap-break-word">{doc.name}</p>
              <p className="text-muted-foreground">
                {moment(doc.createdDate).format('L LT')}
              </p>
              {doc.expiryDate ? (
                <p className="text-muted-foreground">
                  {t('Expires on {date}', {
                    date: moment(doc.expiryDate).format('L')
                  })}
                </p>
              ) : null}
            </div>
            {doc.url ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('View {name}', { name: doc.name })}
                onClick={() => onView(doc)}
              >
                <LuEye className="size-4" />
              </Button>
            ) : null}
            {disabled ? null : (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('Delete {name}', { name: doc.name })}
                onClick={() => onDelete(doc)}
              >
                <LuTrash className="size-4" />
              </Button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function FileActions({
  row,
  onUpload
}: {
  row: FileRow;
  onUpload: (row: FileRow) => void;
}) {
  const t = useTranslations('common');
  return (
    <Button className="gap-2" onClick={() => onUpload(row)}>
      <LuCloudUpload className="size-4" />
      {t('Upload the document')}
    </Button>
  );
}

export default function FileDetailsDrawer({
  row,
  open,
  onOpenChange,
  disabled,
  onView,
  onDelete,
  onUpload
}: {
  row: FileRow | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
  onView: (doc: DocumentType) => void;
  onDelete: (doc: DocumentType) => void;
  onUpload: (row: FileRow) => void;
}) {
  const t = useTranslations('common');

  const closeThen =
    <T,>(action: (value: T) => void) =>
    (value: T) => {
      onOpenChange(false);
      action(value);
    };

  return (
    <Drawer open={open && !!row} onOpenChange={onOpenChange}>
      <DrawerContent className="mt-0 h-dvh rounded-none md:mt-24 md:h-[70vh] md:rounded-t-[10px]">
        {row ? (
          <>
            <DrawerHeader className="mx-auto w-full max-w-(--breakpoint-lg) border-b px-4 text-left md:px-8">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <DrawerTitle className="text-xl/tight wrap-break-word">
                    {row.template.name}
                  </DrawerTitle>
                  {row.template.description ? (
                    <DrawerDescription className="mt-1 wrap-break-word">
                      {row.template.description}
                    </DrawerDescription>
                  ) : null}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label={t('Close')}
                  onClick={() => onOpenChange(false)}
                >
                  <LuX className="size-5" />
                </Button>
              </div>
            </DrawerHeader>

            <div className="mx-auto w-full max-w-(--breakpoint-lg) flex-1 space-y-5 overflow-y-auto p-4 md:px-8 md:py-5">
              <dl className="divide-y rounded-lg border text-sm">
                <Fact label={t('Status')}>
                  <div className="flex flex-wrap items-center gap-2">
                    <FileStatusBadge status={row.status} />
                    {row.required ? null : (
                      <span className="text-muted-foreground">
                        {t('Optional')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1">{statusText(t, row)}</p>
                </Fact>
                {row.template.hasExpiryDate ? (
                  <Fact label={t('Expiry date')}>
                    {row.versions[0]?.expiryDate
                      ? moment(row.versions[0].expiryDate).format('L')
                      : '-'}
                  </Fact>
                ) : null}
              </dl>

              {row.versions.length ? (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground">
                    {t('Document history')}
                  </h3>
                  <History
                    versions={row.versions}
                    disabled={disabled}
                    onView={onView}
                    onDelete={closeThen(onDelete)}
                  />
                </section>
              ) : null}
            </div>

            <DrawerActionBar className="flex-wrap">
              <FileActions row={row} onUpload={closeThen(onUpload)} />
            </DrawerActionBar>
          </>
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}

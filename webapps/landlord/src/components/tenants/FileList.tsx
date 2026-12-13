import { Button } from '@microrealestate/commonui/components/ui/button';
import { Card } from '@microrealestate/commonui/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import type { DocumentType } from '@microrealestate/shared';
import moment from 'moment';
import { useTranslations } from 'next-intl';
import { LuChevronRight, LuEye } from 'react-icons/lu';
import { useMediaQuery } from 'usehooks-ts';
import { type FileRow, FileStatusBadge } from './FileStatus';

type FileListProps = {
  rows: FileRow[];
  onOpen: (row: FileRow) => void;
  onView: (doc: DocumentType) => void;
};

function FileName({ row, onOpen }: { row: FileRow; onOpen: () => void }) {
  const t = useTranslations('common');
  return (
    <div className="min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        className="max-w-full text-left text-base font-semibold wrap-break-word hover:underline"
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
      >
        {row.template.name}
      </button>
      <div className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
        {row.required ? null : <span>{t('Optional')}</span>}
      </div>
    </div>
  );
}

function FileTable({ rows, onOpen, onView }: FileListProps) {
  const t = useTranslations('common');
  return (
    <Card className="overflow-clip p-0">
      <Table className="w-full table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t('Document')}</TableHead>
            <TableHead className="w-52">{t('Status')}</TableHead>
            <TableHead className="w-28">{t('Expiry date')}</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">{t('Actions')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const current = row.versions[0];
            return (
              <TableRow
                key={row.template._id}
                className="cursor-pointer"
                onClick={() => onOpen(row)}
              >
                <TableCell>
                  <FileName row={row} onOpen={() => onOpen(row)} />
                </TableCell>
                <TableCell>
                  <FileStatusBadge status={row.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {current?.expiryDate
                    ? moment(current.expiryDate).format('L')
                    : '-'}
                </TableCell>
                <TableCell className="py-2 pr-2">
                  <div className="flex items-center justify-end gap-1 text-muted-foreground">
                    {current?.url ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('View {name}', {
                          name: row.template.name
                        })}
                        onClick={(event) => {
                          event.stopPropagation();
                          onView(current);
                        }}
                      >
                        <LuEye className="size-4" />
                      </Button>
                    ) : null}
                    <LuChevronRight
                      className="mr-2.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

function FileCardList({ rows, onOpen }: FileListProps) {
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <Card
          key={row.template._id}
          className="flex cursor-pointer items-center gap-3 p-3 active:bg-accent"
          onClick={() => onOpen(row)}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <FileName row={row} onOpen={() => onOpen(row)} />
            <FileStatusBadge status={row.status} />
          </div>
          <LuChevronRight
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Card>
      ))}
    </div>
  );
}

export default function FileList(props: FileListProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  return isDesktop ? <FileTable {...props} /> : <FileCardList {...props} />;
}

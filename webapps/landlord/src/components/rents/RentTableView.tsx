import { Card } from '@microrealestate/commonui/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import { cn } from '@microrealestate/commonui/utils';
import { useTranslations } from 'next-intl';
import { LuChevronRight } from 'react-icons/lu';
import { useMultiSelectionContext } from '../MultiSelection';
import {
  LeftToPay,
  Money,
  RentDueDate,
  RentEmailSummary,
  RentProgress,
  useRentPropertySummary
} from './RentCells';
import {
  RentCheckbox,
  SelectAllCheckbox,
  SortHeader,
  TenantName
} from './RentTableParts';
import { rentKey } from './rentView';
import type { RentTableViewProps } from './types';

export default function RentTableView({
  rents,
  selectableIds,
  canSelect,
  sort,
  onSort,
  onDetails,
  pagePeriod
}: RentTableViewProps) {
  const t = useTranslations('common');
  const propertySummary = useRentPropertySummary();
  const { selected } = useMultiSelectionContext();
  const firstColumnPadding = canSelect ? '' : 'pl-4';

  return (
    <Card className="@container p-0 overflow-x-auto">
      <Table className="w-full">
        <TableHeader>
          <TableRow className="text-nowrap hover:bg-transparent">
            {canSelect ? (
              <TableHead className="w-11 pl-4">
                <SelectAllCheckbox selectableIds={selectableIds} />
              </TableHead>
            ) : null}
            <SortHeader
              sortKey="tenant"
              sort={sort}
              onSort={onSort}
              className={cn('min-w-48', firstColumnPadding)}
            >
              {t('Tenant')}
            </SortHeader>
            <SortHeader
              sortKey="due"
              sort={sort}
              onSort={onSort}
              className="w-px whitespace-nowrap"
            >
              {t('Due date')}
            </SortHeader>
            <TableHead className="hidden w-px text-right text-xs uppercase tracking-wide @4xl:table-cell">
              {t('Rent due')}
            </TableHead>
            <TableHead className="hidden w-px text-right text-xs uppercase tracking-wide @3xl:table-cell">
              {t('Paid')}
            </TableHead>
            <SortHeader
              sortKey="left"
              sort={sort}
              onSort={onSort}
              className="w-px text-right"
            >
              {t('Left to pay')}
            </SortHeader>
            <TableHead className="w-8" aria-hidden="true" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rents.map((rent) => {
            const key = rentKey(rent);
            const isSelected = selected.has(key);
            return (
              <TableRow
                key={key}
                className={cn('cursor-pointer', isSelected && 'bg-primary/5')}
                onClick={() => onDetails(rent)}
              >
                {canSelect ? (
                  <TableCell
                    className="pl-4"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <RentCheckbox rent={rent} />
                  </TableCell>
                ) : null}
                <TableCell className={cn('align-middle', firstColumnPadding)}>
                  <TenantName
                    rent={rent}
                    onOpen={onDetails}
                    className="hover:underline"
                  />
                  <div className="line-clamp-2 text-sm text-muted-foreground">
                    {propertySummary(rent)}
                  </div>
                  <RentEmailSummary rent={rent} />
                </TableCell>
                <TableCell className="align-middle whitespace-nowrap">
                  <RentDueDate
                    rent={rent}
                    pagePeriod={pagePeriod}
                    layout="stacked"
                  />
                </TableCell>
                <TableCell className="hidden align-middle text-right whitespace-nowrap leading-6 @4xl:table-cell">
                  <Money
                    value={Math.max(0, rent.totalAmount)}
                    className={
                      rent.totalAmount <= 0
                        ? 'text-muted-foreground'
                        : undefined
                    }
                  />
                </TableCell>
                <TableCell className="hidden align-middle text-right whitespace-nowrap leading-6 @3xl:table-cell">
                  {rent.payment > 0 ? (
                    <Money
                      value={rent.payment}
                      className="font-bold text-success"
                    />
                  ) : null}
                </TableCell>
                <TableCell className="align-middle text-right">
                  <div className="leading-6 whitespace-nowrap">
                    <LeftToPay
                      rent={rent}
                      layout="stacked"
                      className="text-base"
                    />
                  </div>
                  <RentProgress rent={rent} className="mt-2 ml-auto w-28" />
                </TableCell>
                <TableCell className="w-8 pr-3">
                  <LuChevronRight
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

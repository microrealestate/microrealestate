'use client';
import { Button } from '@microrealestate/commonui/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader
} from '@microrealestate/commonui/components/ui/card';
import {
  bucketBounds,
  PeriodRangePicker
} from '@microrealestate/commonui/components/ui/PeriodRangePicker';
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import moment, { type Moment } from 'moment';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { DownloadButton } from '@/components/download-button';
import type { Lease, Receipt } from '@/types';
import { getFormatTimeRange } from '@/utils';
import { getFormatNumber } from '@/utils/formatnumber';

const MIN_VISIBLE_RECEIPTS = 6;

type Range = { from: Moment; to: Moment };

function ReceiptDownloadCell({
  lease,
  receipt,
  documentType,
  available
}: {
  lease: Lease;
  receipt: Receipt;
  documentType: 'receipt' | 'rentnotice';
  available: boolean;
}) {
  return (
    <TableCell className="text-center">
      {available ? (
        <DownloadButton
          tenant={lease.tenant}
          receipt={receipt}
          documentType={documentType}
        />
      ) : null}
    </TableCell>
  );
}

export function ReceiptNoticeTable({ lease }: { lease: Lease }) {
  const t = useTranslations('common');
  const locale = useLocale();
  const [showFullList, setShowFullList] = useState(false);
  const [range, setRange] = useState<Range | null>(() => {
    if (!lease.beginDate) {
      return null;
    }
    const anchor =
      lease.status !== 'active'
        ? (lease.terminationDate ?? lease.endDate)
        : new Date();
    return anchor ? bucketBounds(moment(anchor), 'years') : null;
  });

  const filteredReceipts = useMemo(() => {
    if (!range) {
      return lease.receipts;
    }
    return lease.receipts.filter((receipt) =>
      moment(String(receipt.term), 'YYYYMMDDHH').isBetween(
        range.from,
        range.to,
        undefined,
        '[]'
      )
    );
  }, [range, lease.receipts]);

  const visibleReceipts = useMemo(() => {
    if (filteredReceipts.length <= MIN_VISIBLE_RECEIPTS) {
      return filteredReceipts;
    }
    return showFullList
      ? filteredReceipts
      : filteredReceipts.slice(0, MIN_VISIBLE_RECEIPTS);
  }, [showFullList, filteredReceipts]);

  const formatNumber = getFormatNumber(locale, lease.landlord.currency);
  const formatTimeRange = getFormatTimeRange(locale, lease.rentFrequency, t);

  const onRangeChange = useCallback((next: Range | null) => {
    setShowFullList(false);
    setRange(next);
  }, []);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-0">
        {lease.beginDate ? (
          <div className="flex justify-end items-center gap-2">
            <PeriodRangePicker
              timeRange="years"
              from={range?.from ?? null}
              onChange={onRangeChange}
            />
          </div>
        ) : (
          <p className="font-medium">{t('Receipts')}</p>
        )}
      </CardHeader>
      <CardContent className="pt-4 px-0 pb-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableCell className="pl-6">{t('Period')}</TableCell>
              <TableCell className="text-right hidden sm:table-cell">
                {t('Rent')}
              </TableCell>
              <TableCell className="text-center hidden lg:table-cell">
                {t('Method')}
              </TableCell>
              <TableCell className="text-right hidden sm:table-cell">
                {t('Paid')}
              </TableCell>
              <TableCell className="text-center">{t('Notice')}</TableCell>
              <TableCell className="text-center">{t('Receipt')}</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleReceipts.map((receipt) => {
              const mTerm = moment(String(receipt.term), 'YYYYMMDDHH');
              const isNowTerm = mTerm.isSame(moment(), lease.rentFrequency);
              return (
                <TableRow
                  key={`${lease.tenant.id}_${receipt.id}`}
                  className="hover:bg-inherit"
                >
                  <TableCell className="pl-6 sm:uppercase">
                    <span>{formatTimeRange(receipt.term)}</span>
                    <span className="block text-xs text-muted-foreground sm:hidden">
                      {formatNumber({ value: receipt.grandTotal })}
                      {receipt.payment > 0 &&
                        ` - ${t('{amount} paid', { amount: formatNumber({ value: receipt.payment }) })}`}
                    </span>
                  </TableCell>
                  <TableCell className="text-right hidden sm:table-cell">
                    {formatNumber({ value: receipt.grandTotal })}
                  </TableCell>
                  <TableCell className="text-center hidden lg:table-cell">
                    {[...new Set(receipt.methods)]
                      .map((method) => t(method))
                      .join(', ')}
                  </TableCell>
                  <TableCell className="text-right hidden sm:table-cell">
                    {!isNowTerm || receipt.payment > 0
                      ? formatNumber({ value: receipt.payment })
                      : ''}
                  </TableCell>
                  <ReceiptDownloadCell
                    lease={lease}
                    receipt={receipt}
                    documentType="rentnotice"
                    available={!isNowTerm || receipt.status !== 'unpaid'}
                  />
                  <ReceiptDownloadCell
                    lease={lease}
                    receipt={receipt}
                    documentType="receipt"
                    available={!isNowTerm || receipt.status !== 'unpaid'}
                  />
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {filteredReceipts.length > MIN_VISIBLE_RECEIPTS && (
          <div className="p-4 pt-2">
            <Button
              variant="secondary"
              className="w-full text-sm"
              onClick={() => setShowFullList(!showFullList)}
            >
              {showFullList ? t('Show less') : t('Show more')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

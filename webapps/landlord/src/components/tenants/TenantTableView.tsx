import { Card } from '@microrealestate/commonui/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@microrealestate/commonui/components/ui/table';
import { useTranslations } from 'next-intl';
import { TENANT_CHECKS } from '@/utils/tenantgaps';
import {
  GapCell,
  type OpenTenant,
  TenantDetails,
  type TenantRow,
  useCheckLabels,
  useGapText
} from './TenantGaps';

export default function TenantTableView({
  rows,
  onOpen
}: {
  rows: TenantRow[];
  onOpen: OpenTenant;
}) {
  const t = useTranslations('common');
  const checkLabels = useCheckLabels();
  const gapText = useGapText();

  return (
    <Card className="@container overflow-clip p-0">
      <Table
        className="w-full table-fixed"
        containerClassName="overflow-visible"
      >
        <TableHeader className="sticky top-[calc(var(--shell-top,0px)+var(--sticky-header-h,0px))] z-30 bg-card [&_th]:shadow-[inset_0_-1px_0_var(--color-border)]">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-1/4 pl-4 text-xs font-semibold uppercase tracking-wide">
              {t('Tenant')}
            </TableHead>
            {TENANT_CHECKS.map((check) => (
              <TableHead
                key={check}
                className="px-1 py-2 text-center text-xs font-semibold uppercase tracking-wide"
              >
                {checkLabels[check]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ tenant, gaps }) => (
            <TableRow
              key={tenant._id}
              className="cursor-pointer"
              onClick={() => onOpen(tenant)}
            >
              <TableCell className="pl-4 align-middle">
                <button
                  type="button"
                  title={tenant.name}
                  className="block max-w-full truncate text-left text-base font-semibold hover:underline"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpen(tenant);
                  }}
                >
                  {tenant.name}
                </button>
                <TenantDetails tenant={tenant} />
              </TableCell>
              {TENANT_CHECKS.map((check) => {
                const gap = gaps.find((gap) => gap.check === check);
                const hidden =
                  check !== 'setup' &&
                  gaps.some((gap) => gap.check === 'setup');
                return (
                  <TableCell
                    key={check}
                    className="p-1 text-center align-middle"
                  >
                    {hidden ? null : (
                      <GapCell
                        text={gap && gapText(gap)}
                        onClick={() => onOpen(tenant, check)}
                      />
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

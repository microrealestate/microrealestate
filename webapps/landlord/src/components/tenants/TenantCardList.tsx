import { Card } from '@microrealestate/commonui/components/ui/card';
import { useTranslations } from 'next-intl';
import { LuCheck, LuChevronRight } from 'react-icons/lu';
import {
  GapValue,
  type OpenTenant,
  TenantDetails,
  type TenantRow,
  useCheckLabels,
  useGapText
} from './TenantGaps';

export default function TenantCardList({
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
    <div className="space-y-2">
      {rows.map(({ tenant, gaps }) => (
        <Card
          key={tenant._id}
          className="cursor-pointer space-y-2 p-3 active:bg-accent"
          onClick={() => onOpen(tenant)}
        >
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                className="max-w-full text-left text-base font-semibold line-clamp-2 wrap-break-word"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpen(tenant);
                }}
              >
                {tenant.name}
              </button>
              <div className="-mr-8">
                <TenantDetails tenant={tenant} />
              </div>
            </div>
            {gaps.length ? null : (
              <span className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                <LuCheck className="size-4" aria-hidden="true" />
                {t('All set')}
              </span>
            )}
            <LuChevronRight
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
          {gaps.length ? (
            <ul className="space-y-1">
              {gaps.map((gap) => (
                <li
                  key={gap.check}
                  className="flex min-h-9 items-center gap-3 py-1 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {checkLabels[gap.check]}
                  </span>
                  <GapValue text={gapText(gap)} className="max-w-1/2" />
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      ))}
    </div>
  );
}

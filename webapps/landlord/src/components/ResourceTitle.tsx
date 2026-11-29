import type { ReactNode } from 'react';

type ResourceTitleProps = {
  icon?: ReactNode;
  title: string;
  badge?: ReactNode;
};

export default function ResourceTitle({
  icon,
  title,
  badge
}: ResourceTitleProps) {
  return (
    <h1 className="flex min-w-0 items-center gap-2 text-base/tight font-semibold">
      {icon ? <span className="flex shrink-0 items-center">{icon}</span> : null}
      <span className="min-w-0 truncate">{title}</span>
      {badge ? (
        <span className="flex shrink-0 items-center">{badge}</span>
      ) : null}
    </h1>
  );
}

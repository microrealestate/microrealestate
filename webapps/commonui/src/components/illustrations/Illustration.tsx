import type { ReactNode } from 'react';
import { cn } from '../../utils';

interface IllustrationProps {
  label?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export default function Illustration({
  label,
  hint,
  className,
  children
}: IllustrationProps) {
  return (
    <div
      className={cn('flex h-64 w-full flex-col items-center gap-4', className)}
    >
      <svg
        viewBox="0 0 240 180"
        aria-hidden="true"
        className="min-h-0 w-full flex-1 **:motion-reduce:animate-none"
      >
        {children}
      </svg>
      {(!!label || !!hint) && (
        <div className="space-y-1.5 text-center">
          {!!label && <p className="text-xl text-muted-foreground">{label}</p>}
          {!!hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
      )}
    </div>
  );
}

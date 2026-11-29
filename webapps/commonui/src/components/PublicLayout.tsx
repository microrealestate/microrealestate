import type { ReactNode } from 'react';

interface PublicLayoutProps {
  subtitle?: string;
  illustration?: ReactNode;
  children: ReactNode;
}

export default function PublicLayout({
  subtitle,
  illustration,
  children
}: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen bg-white dark:bg-background">
      <div className="hidden md:flex flex-col items-center justify-center space-y-8 py-10 text-center font-medium bg-sky-900 text-white/95 w-xl">
        <div className="space-y-2">
          <div className="text-4xl">MicroRealEstate</div>
          {subtitle && <div>{subtitle}</div>}
        </div>
        {illustration ? (
          <div className="h-64 w-full">{illustration}</div>
        ) : null}
      </div>
      <div className="flex w-full flex-col py-6 md:py-0">
        <div className="flex flex-col items-center gap-4 md:hidden">
          <div className="space-y-2 text-center font-medium">
            <div className="text-4xl">MicroRealEstate</div>
            {subtitle && <div>{subtitle}</div>}
          </div>
          {illustration ? (
            <div className="h-36 w-full max-w-xs">{illustration}</div>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col mt-10 md:mt-0 md:justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '../../utils';

export function StickyHeader({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  const [stuck, setStuck] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const offset =
      Number.parseFloat(
        getComputedStyle(sentinel).getPropertyValue('--shell-top')
      ) || 0;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      { rootMargin: `-${offset + 1}px 0px 0px 0px`, threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    const parent = header?.parentElement;
    if (!header || !parent) return;

    const observer = new ResizeObserver(() =>
      parent.style.setProperty(
        '--sticky-header-h',
        `${header.getBoundingClientRect().height}px`
      )
    );

    observer.observe(header);
    return () => {
      observer.disconnect();
      parent.style.removeProperty('--sticky-header-h');
    };
  }, []);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" />
      <div
        ref={headerRef}
        className={cn(
          'sticky top-(--shell-top,0px) z-40 bg-card p-3 transition-shadow',
          stuck
            ? '-mx-4 rounded-none border-b md:mx-0 md:rounded-lg md:border md:shadow-md'
            : 'rounded-lg border',
          className
        )}
      >
        {children}
      </div>
    </>
  );
}

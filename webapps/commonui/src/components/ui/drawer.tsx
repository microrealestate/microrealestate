import * as React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import { cn } from '../../utils';

const Drawer = ({
  shouldScaleBackground = true,
  repositionInputs = false,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) => (
  <DrawerPrimitive.Root
    shouldScaleBackground={shouldScaleBackground}
    repositionInputs={repositionInputs}
    {...props}
  />
);
Drawer.displayName = 'Drawer';

const DrawerTrigger = DrawerPrimitive.Trigger;

const DrawerPortal = DrawerPrimitive.Portal;

const DrawerClose = DrawerPrimitive.Close;

const DrawerOverlay = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Overlay
    ref={ref}
    className={cn('fixed inset-0 z-50 bg-black/80', className)}
    {...props}
  />
));
DrawerOverlay.displayName = DrawerPrimitive.Overlay.displayName;

function FitVisualViewport() {
  React.useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return;
    }
    const root = document.documentElement;

    const revealFocusedField = () => {
      const field = document.activeElement;
      if (
        !(field instanceof HTMLElement) ||
        !field.closest('[data-vaul-drawer]') ||
        !(field.matches('input, textarea, select') || field.isContentEditable)
      ) {
        return;
      }
      requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest' }));
    };

    const fit = () => {
      const bottom = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop
      );
      root.style.setProperty('--drawer-height', `${viewport.height}px`);
      root.style.setProperty('--drawer-bottom', `${bottom}px`);
    };

    const onResize = () => {
      fit();
      revealFocusedField();
    };

    fit();
    viewport.addEventListener('resize', onResize);
    viewport.addEventListener('scroll', fit);
    document.addEventListener('focusin', revealFocusedField);
    return () => {
      viewport.removeEventListener('resize', onResize);
      viewport.removeEventListener('scroll', fit);
      document.removeEventListener('focusin', revealFocusedField);
      root.style.removeProperty('--drawer-height');
      root.style.removeProperty('--drawer-bottom');
    };
  }, []);

  return null;
}

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content> & {
    hideHandle?: boolean;
    fullScreen?: boolean;
  }
>(
  (
    { hideHandle = false, fullScreen = false, className, children, ...props },
    ref
  ) => (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        ref={ref}
        className={cn(
          'fixed inset-x-0 bottom-(--drawer-bottom,0px) z-50 mt-24 flex h-auto max-h-(--drawer-height,100dvh) flex-col rounded-t-[10px] border bg-popover text-popover-foreground',
          fullScreen ? 'm-0! h-(--drawer-height,100dvh) w-full' : '',
          className
        )}
        {...props}
      >
        <FitVisualViewport />
        {!hideHandle ? (
          <div className="mx-auto mt-4 h-2 w-[100px] rounded-full bg-muted-foreground/40" />
        ) : null}
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
);
DrawerContent.displayName = 'DrawerContent';

const DrawerHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('grid gap-1.5 p-4 text-center sm:text-left', className)}
    {...props}
  />
);
DrawerHeader.displayName = 'DrawerHeader';

const DrawerFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('mt-auto flex flex-col gap-2 p-4', className)}
    {...props}
  />
);
DrawerFooter.displayName = 'DrawerFooter';

const DrawerTitle = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Title
    ref={ref}
    className={cn(
      'text-lg font-semibold leading-none tracking-tight',
      className
    )}
    {...props}
  />
));
DrawerTitle.displayName = DrawerPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
));
DrawerDescription.displayName = DrawerPrimitive.Description.displayName;

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription
};

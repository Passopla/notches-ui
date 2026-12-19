'use client';

import * as React from 'react';
import { Tabs } from 'radix-ui';

import { cn } from '@/lib/utils';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export const NotchTabs = Tabs.Root;
export const NotchTabsContent = Tabs.Content;

/**
 * A bar with a bite cut out of it behind the active tab. The bite slides along
 * when the tab changes, and the bar scrolls sideways if it runs out of room.
 */
export const NotchTabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Tabs.List>>(
  function NotchTabsList({ className, children, ...props }, ref) {
    const list = React.useRef<HTMLDivElement>(null);
    const [active, setActive] = React.useState<{ left: number; width: number } | null>(null);
    React.useImperativeHandle(ref, () => list.current!, []);

    React.useEffect(() => {
      const el = list.current!;
      const measure = () => {
        const tab = el.querySelector<HTMLElement>('[data-slot=notch-tab][data-state=active]');
        setActive(tab && { left: tab.offsetLeft, width: tab.offsetWidth });
      };
      measure();
      // Covers a new active tab, tabs added or renamed, and a font loading late.
      const changes = new MutationObserver(measure);
      changes.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
      const sizes = new ResizeObserver(measure);
      sizes.observe(el);
      for (const tab of el.querySelectorAll('[data-slot=notch-tab]')) sizes.observe(tab);
      return () => { changes.disconnect(); sizes.disconnect(); };
    }, []);

    return (
      <div className={cn('max-w-full overflow-x-auto [scrollbar-width:none]', className)}>
        <NotchTile className="w-max overflow-clip [--notch-gap:0px]">
          {/* The bite runs the bar's full height, with the notch curves on both sides. The bar reaches 1px below
              the list, out of sight, so the outline keeps a strip of panel under the bite and stays one shape. */}
          <NotchTileContent className="absolute inset-x-0 top-0 -bottom-px bg-notch-control p-0" />
          {active && (
            <NotchDock
              aria-hidden="true"
              className="pointer-events-none inset-y-0 transition-[left,width] duration-(--notch-duration) ease-(--notch-ease)"
              style={active}
            />
          )}
          <Tabs.List ref={list} data-slot="notch-tabs-list" className="relative z-20 flex h-13" {...props}>
            {children}
          </Tabs.List>
        </NotchTile>
      </div>
    );
  },
);

export const NotchTab = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof Tabs.Trigger>>(
  function NotchTab({ className, ...props }, ref) {
    return (
      <Tabs.Trigger
        ref={ref}
        data-slot="notch-tab"
        className={cn(
          'inline-flex cursor-pointer items-center gap-2 px-5 font-mono text-[11px] font-bold tracking-[0.14em] whitespace-nowrap text-notch-control-foreground uppercase transition-colors outline-none focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-4 disabled:opacity-45 data-[state=active]:text-notch-control',
          className,
        )}
        {...props}
      />
    );
  },
);

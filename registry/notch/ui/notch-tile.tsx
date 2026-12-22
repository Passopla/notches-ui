'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { useNotchEdge } from '@/registry/notch/lib/notch-edge';
import { notchPlacements, useNotchControl, useNotchOutline, type NotchPlacement } from '@/registry/notch/lib/notch-react';
import type { NotchTracker } from '@/registry/notch/lib/notch-tracker';

interface TileContextValue {
  tracker: NotchTracker;
  content: React.RefObject<HTMLDivElement | null>;
}
const TileContext = React.createContext<TileContextValue | null>(null);

function useTile(user: string): TileContextValue {
  const tile = React.useContext(TileContext);
  if (!tile) throw new Error(`${user} must be used inside <NotchTile>`);
  return tile;
}

/**
 * A tile with bites cut out of it, one around each `NotchDock`. The bites are
 * real holes, so whatever is behind the tile shows through.
 * Needs one `NotchTileContent`.
 */
export const NotchTile = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  function NotchTile({ className, children, ...props }, ref) {
    const root = React.useRef<HTMLDivElement>(null);
    const content = React.useRef<HTMLDivElement>(null);
    const { tracker, probes } = useNotchOutline(() => {
      if (!content.current) throw new Error('<NotchTile> needs a <NotchTileContent>');
      return {
        root: root.current!,
        box: content.current,
        draw: (panel) => { content.current!.style.clipPath = `path("${panel}")`; },
      };
    });
    const context = React.useMemo(() => ({ tracker, content }), [tracker]);

    React.useImperativeHandle(ref, () => root.current!, []);

    return (
      <TileContext.Provider value={context}>
        <div
          ref={root}
          data-slot="notch-tile"
          className={cn('relative isolate flex min-w-0 flex-col [--notch-inset:0px]', className)}
          {...props}
        >
          {children}
          {probes}
        </div>
      </TileContext.Provider>
    );
  },
);

/** The tile itself: background, image and content. Everything in it is clipped. */
export const NotchTileContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  function NotchTileContent({ className, ...props }, ref) {
    const { content } = useTile('NotchTileContent');
    const edge = useNotchEdge('in');
    React.useImperativeHandle(ref, () => content.current!, [content]);
    return (
      // Only there to carry the blur, which has to come after the clipping. Not a box until then.
      <div className={edge.url ? 'flex min-h-0 min-w-0 flex-1 flex-col' : 'contents'} style={{ filter: edge.url }}>
        <div
          ref={content}
          data-slot="notch-tile-content"
          className={cn('box-border min-h-0 flex-1 rounded-(--notch-radius) bg-notch-panel p-6 text-notch-panel-foreground', className)}
          {...props}
        />
        {edge.probes}
        {edge.filter && <svg aria-hidden="true" className="absolute size-0">{edge.filter}</svg>}
      </div>
    );
  },
);

export interface NotchDockProps extends React.ComponentPropsWithoutRef<'div'> {
  /** Where it docks. Leave it out to position the dock yourself with classes. */
  placement?: NotchPlacement;
}

/** Wraps a control docked in the tile's edge. The bite fits whatever is in it. */
export const NotchDock = React.forwardRef<HTMLDivElement, NotchDockProps>(
  function NotchDock({ placement, className, ...props }, ref) {
    const dock = useNotchControl(useTile('NotchDock').tracker, ref);
    return (
      <div
        ref={dock}
        data-slot="notch-dock"
        className={cn('absolute z-10 flex items-center gap-2', placement && notchPlacements[placement], className)}
        {...props}
      />
    );
  },
);

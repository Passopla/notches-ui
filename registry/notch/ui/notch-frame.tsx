'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { cutOut } from '@/registry/notch/lib/build-notch-path';
import { useNotchEdge } from '@/registry/notch/lib/notch-edge';
import { notchPlacements, useIsomorphicLayoutEffect, useNotchControl, useNotchOutline, type NotchPlacement } from '@/registry/notch/lib/notch-react';
import type { NotchTracker } from '@/registry/notch/lib/notch-tracker';

const FrameContext = React.createContext<NotchTracker | null>(null);

function useFrame(user: string): NotchTracker {
  const tracker = React.useContext(FrameContext);
  if (!tracker) throw new Error(`${user} must be used inside <NotchFrame>`);
  return tracker;
}

/**
 * Returns `update()`, to re-measure after a move the frame can't see for itself,
 * such as a slot pushed along by content that isn't a slot.
 */
export function useNotchFrame() {
  const { update } = useFrame('useNotchFrame');
  return { update };
}

/**
 * A frame whose inner edge curves around every `NotchSlot` inside it. It fills
 * whatever size you give it. Thickness, gap, radius, blur and colour are CSS tokens.
 */
export const NotchFrame = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  function NotchFrame({ className, children, ...props }, ref) {
    const root = React.useRef<HTMLDivElement>(null);
    const svg = React.useRef<SVGSVGElement>(null);
    const path = React.useRef<SVGPathElement>(null);
    const halo = React.useRef<SVGPathElement>(null);
    const shape = React.useRef('');
    const edge = useNotchEdge('out');
    const { tracker, probes } = useNotchOutline(() => ({
      root: root.current!,
      box: svg.current!,
      draw: (panel, width, height) => {
        path.current!.setAttribute('d', cutOut(panel, width, height));
        // Drawn well past the box, so only the inner edge blurs.
        shape.current = `M-200,-200 H${width + 200} V${height + 200} H-200 Z ${panel}`;
        halo.current?.setAttribute('d', shape.current);
      },
    }));
    useIsomorphicLayoutEffect(() => halo.current?.setAttribute('d', shape.current), [edge.url]);

    React.useImperativeHandle(ref, () => root.current!, []);

    return (
      <FrameContext.Provider value={tracker}>
        <div
          ref={root}
          data-slot="notch-frame"
          className={cn('relative isolate overflow-hidden bg-notch-frame [--notch-inset:var(--notch-thickness)]', className)}
          {...props}
        >
          {children}
          <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full">
            <path ref={path} fillRule="evenodd" className="fill-notch-frame" />
            {edge.filter}
            {edge.url && <path ref={halo} fillRule="evenodd" filter={edge.url} />}
          </svg>
          {probes}
          {edge.probes}
        </div>
      </FrameContext.Provider>
    );
  },
);

/**
 * The area the frame surrounds. It is a plain rounded panel on its own, so the
 * page already looks right before JavaScript draws the notches.
 */
export const NotchPanel = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  function NotchPanel({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        data-slot="notch-panel"
        className={cn(
          'absolute inset-(--notch-thickness) overflow-auto rounded-(--notch-radius) bg-notch-panel text-notch-panel-foreground',
          className,
        )}
        {...props}
      />
    );
  },
);

export interface NotchSlotProps extends React.ComponentPropsWithoutRef<'div'> {
  /** Where it sits. Leave it out to position the slot yourself with classes. */
  placement?: NotchPlacement;
}

/** Wraps a control that sits in the frame. The panel edge keeps clear of it. */
export const NotchSlot = React.forwardRef<HTMLDivElement, NotchSlotProps>(
  function NotchSlot({ placement, className, ...props }, ref) {
    const slot = useNotchControl(useFrame('NotchSlot'), ref);
    return (
      <div
        ref={slot}
        data-slot="notch-slot"
        className={cn('absolute z-20 flex items-center gap-2', placement && notchPlacements[placement], className)}
        {...props}
      />
    );
  },
);

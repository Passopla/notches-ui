'use client';

import * as React from 'react';

import { createNotchTracker, type NotchTracker, type TrackerElements } from '@/registry/notch/lib/notch-tracker';

export const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** Where a control sits. Classes read --notch-inset: its distance from the edge. */
export const notchPlacements = {
  'top-left': 'top-(--notch-inset) left-(--notch-inset)',
  top: 'top-(--notch-inset) inset-x-0 mx-auto w-fit',
  'top-right': 'top-(--notch-inset) right-(--notch-inset)',
  right: 'right-(--notch-inset) inset-y-0 my-auto h-fit',
  'bottom-right': 'bottom-(--notch-inset) right-(--notch-inset)',
  bottom: 'bottom-(--notch-inset) inset-x-0 mx-auto w-fit',
  'bottom-left': 'bottom-(--notch-inset) left-(--notch-inset)',
  left: 'left-(--notch-inset) inset-y-0 my-auto h-fit',
} as const;

export type NotchPlacement = keyof typeof notchPlacements;

/** One tracker for the life of the component, running while it is mounted. */
export function useNotchOutline(elements: () => Omit<TrackerElements, 'edgeProbe' | 'radiusProbe'>) {
  const [tracker] = React.useState(createNotchTracker);
  const edgeProbe = React.useRef<HTMLSpanElement>(null);
  const radiusProbe = React.useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(
    () => tracker.mount({
      ...elements(),
      edgeProbe: edgeProbe.current!,
      radiusProbe: radiusProbe.current!,
    }),
    [tracker], // `elements` only reads refs and setters, so it can't go stale
  );

  // Invisible boxes sized by the tokens, so any CSS length resolves to pixels
  // and a changed token is noticed as a resize.
  const probe = 'pointer-events-none invisible absolute top-0 left-0';
  const probes = (
    <>
      <span ref={edgeProbe} aria-hidden="true" className={`${probe} h-(--notch-gap) w-(--notch-inset)`} />
      {/* Its height follows the control radius only so that changing it wakes the
          tracker, which reads the controls' corners. Clipped: it can be 9999px. */}
      <span aria-hidden="true" className={`${probe} size-0 overflow-hidden`}>
        <span ref={radiusProbe} className="block h-(--notch-control-radius) w-(--notch-radius)" />
      </span>
    </>
  );
  return { tracker, probes };
}

/** Ref for an element the outline has to keep clear of. */
export function useNotchControl(tracker: NotchTracker, forwarded: React.ForwardedRef<HTMLDivElement>) {
  const element = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(forwarded, () => element.current!, []);
  useIsomorphicLayoutEffect(() => tracker.register(element.current!), [tracker]);
  return element;
}

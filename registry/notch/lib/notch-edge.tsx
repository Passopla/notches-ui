'use client';

import * as React from 'react';

import { useIsomorphicLayoutEffect } from '@/registry/notch/lib/notch-react';

interface Edge { blur: number; spread: number; grain: number }

/** Share of grain dots below each tenth of the noise, so `grain` covers the fade evenly. */
const even = '0 0 0.01 0.06 0.23 0.46 0.69 0.86 0.91 0.91 0.91';
/** How hard a grain dot is. Higher is crisper. */
const HARD = 12;

/**
 * Reads --notch-blur, --notch-spread and --notch-grain, and returns the filter
 * that draws them. `filter` is null while the blur is 0, so a solid edge costs nothing.
 *
 * `out` fades away from a shape, `in` fades into it. Either way the shape stays solid
 * past the edge, however far the blur is turned up.
 */
export function useNotchEdge(side: 'out' | 'in') {
  const id = `notch-edge-${React.useId().replace(/\W/g, '')}`;
  const size = React.useRef<HTMLSpanElement>(null);
  const grit = React.useRef<HTMLSpanElement>(null);
  const [edge, setEdge] = React.useState<Edge | null>(null);

  useIsomorphicLayoutEffect(() => {
    const read = () => {
      const [a, b] = [getComputedStyle(size.current!), getComputedStyle(grit.current!)];
      const amount = (value: string) => Math.min(100, parseFloat(value) || 0) / 100;
      const next = { blur: amount(a.height), spread: parseFloat(a.width) || 0, grain: amount(b.width) };
      setEdge((now) => {
        if (!next.blur || !next.spread) return null;
        return now && now.blur === next.blur && now.spread === next.spread && now.grain === next.grain ? now : next;
      });
    };
    read();
    const tokens = new ResizeObserver(read);
    tokens.observe(size.current!);
    tokens.observe(grit.current!);
    return () => tokens.disconnect();
  }, []);

  // Invisible boxes sized by the tokens, so a changed token is noticed as a resize.
  const probes = (
    <span aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 size-0 overflow-hidden">
      <span ref={size} className="block" style={{ width: 'var(--notch-spread, 0px)', height: 'calc(var(--notch-blur, 0) * 1px)' }} />
      <span ref={grit} className="block" style={{ width: 'calc(var(--notch-grain, 0) * 1px)', height: 1 }} />
    </span>
  );

  const filter = edge && (
    <filter id={id} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
      {/* A blurred edge is half there on the line itself. Doubled, it is whole on the line and gone `spread` away. */}
      <feGaussianBlur in="SourceAlpha" stdDeviation={edge.spread / 2} />
      <feComponentTransfer result="smooth"><feFuncA type="linear" slope="2" intercept={side === 'in' ? -1 : 0} /></feComponentTransfer>
      {edge.grain > 0 && (
        <>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
          <feComponentTransfer result="noise"><feFuncA type="table" tableValues={even} /></feComponentTransfer>
          {/* A dot lands wherever the noise beats the fade. */}
          <feComposite in="smooth" in2="noise" operator="arithmetic" k1="0" k2={HARD} k3={HARD} k4={1 - HARD} result="grain" />
          <feComposite in="grain" in2="smooth" operator="arithmetic" k1="0" k2={edge.grain} k3={1 - edge.grain} k4="0" />
        </>
      )}
      <feComponentTransfer result="mask"><feFuncA type="linear" slope={edge.blur} intercept={side === 'in' ? 1 - edge.blur : 0} /></feComponentTransfer>
      {side === 'out' && <feFlood style={{ floodColor: 'var(--notch-frame)' }} result="colour" />}
      <feComposite in={side === 'out' ? 'colour' : 'SourceGraphic'} in2="mask" operator="in" />
    </filter>
  );
  return { probes, filter, url: edge ? `url(#${id})` : undefined, edge };
}

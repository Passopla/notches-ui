'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { useNotchEdge } from '@/registry/notch/lib/notch-edge';

/** The circle, from its edge in: how much blur each layer adds, and where it is whole and where it is gone, in % of the radius. */
const layers = [[0.15, 45, 100], [0.3, 25, 78], [0.55, 5, 55], [0.8, 0, 34]] as const;

/** A mask full of pinholes. Through them what is underneath stays sharp, which reads as grain. */
const pinholes = (grain: number) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 8 -3.5"/><feComponentTransfer><feFuncA type="linear" slope="${grain}" intercept="${1 - grain}"/></feComponentTransfer></filter><rect width="200" height="200" filter="url(#n)"/></svg>`,
)}")`;

/** What counts as text. Pictures, controls and the boxes around the text stay sharp. */
const TEXT = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption, dt, dd, label, td, th';
const NOT_TEXT = 'button, select, textarea, iframe, svg, [data-slot=notch-button], [data-slot=notch-slot]';

/** The lines of text inside the circle, one box each, in its own coordinates. */
function textLines(root: Element, left: number, top: number, size: number, pad: number) {
  const lines: [number, number, number, number][] = [];
  const range = document.createRange();
  const inside = (r: DOMRect) => r.right > left && r.left < left + size && r.bottom > top && r.top < top + size;
  for (const element of root.querySelectorAll(TEXT)) {
    if (element.closest(NOT_TEXT) || !inside(element.getBoundingClientRect())) continue;
    range.selectNodeContents(element);
    // One box per line: a title's letters come back one by one.
    const rows = new Map<string, [number, number, number, number]>();
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2 || !inside(r)) continue;
      const key = `${Math.round(r.top)}:${Math.round(r.bottom)}`;
      const row = rows.get(key);
      rows.set(key, row ? [Math.min(row[0], r.left), row[1], Math.max(row[2], r.right), row[3]] : [r.left, r.top, r.right, r.bottom]);
    }
    for (const [l, t, r, b] of rows.values()) lines.push([l - left - pad, t - top - pad, r - l + 2 * pad, b - t + 2 * pad]);
  }
  return lines;
}

/**
 * Blurs the text under a circle around the pointer: hardest in the middle, gone at its rim.
 * It uses the frame's --notch-blur, --notch-spread and --notch-grain. Wrap it around a panel's
 * content. The frame and its notches stay sharp. It does nothing while the blur is 0, or while
 * --notch-blur-hover is 0.
 */
export const NotchHover = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  function NotchHover({ className, children, onPointerMove, onPointerLeave, ...props }, ref) {
    const root = React.useRef<HTMLDivElement>(null);
    const circle = React.useRef<HTMLDivElement>(null);
    const { probes, edge } = useNotchEdge('out');
    React.useImperativeHandle(ref, () => root.current!, []);

    const radius = edge ? edge.spread * 10 : 0;
    const most = edge ? (edge.spread / 2) * edge.blur : 0;

    /** Moved by hand, not by React, so it keeps up with the pointer. */
    const show = (on: boolean) => circle.current?.style.setProperty('--on', on ? '1' : '0');
    const follow = (event: React.PointerEvent) => {
      const box = circle.current;
      if (!box) return;
      const over = event.target as Element;
      const on = event.pointerType !== 'touch'
        && over.closest('[data-slot=notch-hover]') === root.current
        // A frame within the page takes the pointer with it, and controls in a notch stay sharp.
        && !over.closest('iframe, [data-slot=notch-slot]')
        && getComputedStyle(root.current!).getPropertyValue('--notch-blur-hover').trim() !== '0';
      show(on);
      if (!on) return;
      const from = box.parentElement!.getBoundingClientRect();
      const [left, top] = [event.clientX - radius, event.clientY - radius];
      box.style.transform = `translate(${left - from.left}px, ${top - from.top}px)`;
      // Only the lines of text are let through, their edges faded so the blur has no hard line, then cut to the circle and its grain.
      const size = 2 * radius, soft = Math.max(4, most);
      const lines = textLines(root.current!, left, top, size, soft);
      const text = `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${soft / 2}"/></filter><g filter="url(#f)">${lines.map(([x, y, w, h]) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`).join('')}</g></svg>`,
      )}")`;
      for (const layer of box.children as HTMLCollectionOf<HTMLElement>) {
        layer.style.visibility = lines.length ? '' : 'hidden';
        layer.style.maskImage = `${layer.dataset.mask}, ${text}`;
      }
      // Nothing past the panel it is in, if it is in one.
      const panel = root.current!.closest('[data-slot=notch-panel]')?.getBoundingClientRect();
      const cut = (by: number) => `${Math.max(0, by)}px`;
      box.style.setProperty('--cut', panel
        ? `inset(${cut(panel.top - top)} ${cut(left + 2 * radius - panel.right)} ${cut(top + 2 * radius - panel.bottom)} ${cut(panel.left - left)})`
        : 'none');
    };

    return (
      <div
        ref={root}
        data-slot="notch-hover"
        className={cn('contents', className)}
        onPointerMove={(event) => { onPointerMove?.(event); follow(event); }}
        onPointerLeave={(event) => { onPointerLeave?.(event); show(false); }}
        {...props}
      >
        {children}
        {probes}
        {edge && (
          <div aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[5] size-0">
            <div ref={circle} className="absolute" style={{ width: 2 * radius, height: 2 * radius }}>
              {/* Opacity and clipping go on each layer: on a parent they would cut the layers off from the page behind. */}
              {layers.map(([share, whole, gone]) => {
                const blur = `blur(${(most * share).toFixed(2)}px)`;
                const mask = `radial-gradient(closest-side, #000 ${whole}%, transparent ${gone}%)`;
                return (
                  <div
                    key={share}
                    data-mask={`${edge.grain ? `${pinholes(edge.grain)}, ` : ''}${mask}`}
                    className="absolute inset-0 transition-opacity duration-200 motion-reduce:transition-none"
                    style={{ opacity: 'var(--on, 0)', clipPath: 'var(--cut, none)', backdropFilter: blur, WebkitBackdropFilter: blur, visibility: 'hidden', maskComposite: 'intersect', maskRepeat: 'repeat, no-repeat, no-repeat', maskSize: edge.grain ? 'auto, 100% 100%, 100% 100%' : '100% 100%' }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  },
);

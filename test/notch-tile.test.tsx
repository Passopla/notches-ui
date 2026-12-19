import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { buildPanelPath } from '@/registry/notch/lib/build-notch-path';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';
import './styles.css';

beforeAll(() => page.viewport(1200, 800)); // the phone tokens start at 540px

let root: Root, host: HTMLElement;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function render(ui: React.ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  root.render(<React.StrictMode>{ui}</React.StrictMode>);
  await vi.waitFor(() => expect(clip()).toContain('path('));
  await pause(300); // asleep
}
afterEach(() => { root.unmount(); host.remove(); });

const content = () => host.querySelector<HTMLElement>('[data-slot=notch-tile-content]')!;
const clip = () => content()?.style.clipPath ?? '';
const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
function expectRight() {
  const box = content().getBoundingClientRect();
  const docks = [...host.querySelectorAll('[data-slot=notch-dock]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left - box.left, top: r.top - box.top, right: r.right - box.left, bottom: r.bottom - box.top };
  });
  const want = numbers(buildPanelPath(box.width, box.height, docks, { frame: 0, gap: 8, radius: 22 })!);
  const got = numbers(clip());
  expect(got.length).toBe(want.length);
  expect(Math.max(...got.map((n, i) => Math.abs(n - want[i])))).toBeLessThanOrEqual(0.11);
}

const Tile = ({ corner = 'bottom-right' as const, onClick = () => {} }) => (
  <NotchTile style={{ width: 400, height: 260 }}>
    <NotchTileContent id="content">Hello</NotchTileContent>
    <NotchDock placement={corner}><button id="go" onClick={onClick} style={{ width: 52, height: 52 }}>Go</button></NotchDock>
  </NotchTile>
);

test('cuts a real hole around the dock and leaves the rest whole', async () => {
  await render(<Tile />);
  expectRight();
  const r = content().getBoundingClientRect();
  const hit = (x: number, y: number) => document.elementFromPoint(r.left + x, r.top + y)?.id;
  expect(hit(200, 130)).toBe('content');
  expect(hit(374, 234)).toBe('go');
  expect(hit(343, 255)).not.toBe('content'); // the gap beside the button
});

test('the bite grows with its control', async () => {
  await render(<Tile />);
  const before = clip();
  host.querySelector<HTMLElement>('#go')!.style.width = '180px';
  await vi.waitFor(() => expect(clip()).not.toBe(before));
  await pause(100);
  expectRight();
});

test('grows with its content when it has no fixed height', async () => {
  await render(
    <NotchTile style={{ width: 300 }}>
      <NotchTileContent><div id="tall" style={{ height: 100 }} /></NotchTileContent>
      <NotchDock placement="top-left"><div style={{ width: 80, height: 40 }} /></NotchDock>
      <NotchDock placement="top-right"><div style={{ width: 100, height: 40 }} /></NotchDock>
    </NotchTile>,
  );
  expectRight();
  document.getElementById('tall')!.style.height = '220px';
  await pause(200);
  expect(content().getBoundingClientRect().height).toBe(268);
  expectRight();
});

test('docked controls still take clicks', async () => {
  const onClick = vi.fn();
  await render(<Tile onClick={onClick} />);
  host.querySelector<HTMLElement>('#go')!.click();
  expect(onClick).toHaveBeenCalledOnce();
});

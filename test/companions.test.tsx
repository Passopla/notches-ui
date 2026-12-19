import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchMenu, NotchMenuContent, NotchMenuItem, NotchMenuTrigger } from '@/registry/notch/ui/notch-menu';
import { NotchTab, NotchTabs, NotchTabsContent, NotchTabsList } from '@/registry/notch/ui/notch-tabs';
import './styles.css';

beforeAll(() => page.viewport(1200, 800));

let root: Root, host: HTMLElement;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function render(ui: React.ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  root.render(<React.StrictMode>{ui}</React.StrictMode>);
  await pause(300);
}
afterEach(() => { root.unmount(); host.remove(); });

test('tabs: the bite sits behind the active tab and moves with the arrow keys', async () => {
  await render(
    <NotchTabs defaultValue="one">
      <NotchTabsList aria-label="Example">
        <NotchTab value="one">One</NotchTab><NotchTab value="two">A longer tab</NotchTab><NotchTab value="three">Three</NotchTab>
      </NotchTabsList>
      <NotchTabsContent value="one">First</NotchTabsContent>
      <NotchTabsContent value="two">Second</NotchTabsContent>
    </NotchTabs>,
  );
  const bite = () => host.querySelector('[data-slot=notch-dock]')!.getBoundingClientRect();
  const active = () => host.querySelector('[role=tab][data-state=active]')!.getBoundingClientRect();
  const aligned = () => { expect(Math.abs(bite().left - active().left)).toBeLessThan(1); expect(Math.abs(bite().width - active().width)).toBeLessThan(1); };
  aligned();
  const before = host.querySelector<HTMLElement>('[data-slot=notch-tile-content]')!.style.clipPath;
  host.querySelector<HTMLElement>('[role=tab]')!.focus();
  await userEvent.keyboard('{ArrowRight}');
  await pause(700);
  expect(host.textContent).toContain('Second');
  aligned();
  expect(host.querySelector<HTMLElement>('[data-slot=notch-tile-content]')!.style.clipPath).not.toBe(before);
});

test('tabs: the bite curves with the frame radius, like every other notch', async () => {
  await render(
    <NotchTabs defaultValue="two">
      <NotchTabsList aria-label="Example"><NotchTab value="one">One</NotchTab><NotchTab value="two">Two</NotchTab><NotchTab value="three">Three</NotchTab></NotchTabsList>
    </NotchTabs>,
  );
  const clip = host.querySelector<HTMLElement>('[data-slot=notch-tile-content]')!.style.clipPath;
  const radii = [...clip.matchAll(/A\s*([\d.]+)/g)].map((m) => +m[1]);
  // Smaller only where a step is too short for the full radius, as in the simulator.
  expect(Math.max(...radii)).toBe(22);
});

test('tabs: the bite runs the full height under every tab, with the same curves; labels sit in the middle', async () => {
  await render(
    <NotchTabs defaultValue="one">
      <NotchTabsList aria-label="Example"><NotchTab value="one">One</NotchTab><NotchTab value="two">Two</NotchTab><NotchTab value="three">Three</NotchTab></NotchTabsList>
    </NotchTabs>,
  );
  const list = host.querySelector('[role=tablist]')!.getBoundingClientRect();
  const bite = () => host.querySelector('[data-slot=notch-dock]')!.getBoundingClientRect();
  const clip = () => host.querySelector<HTMLElement>('[data-slot=notch-tile-content]')!.style.clipPath;
  const tabs = () => host.querySelectorAll<HTMLElement>('[role=tab]');
  const middle = (r: DOMRect) => r.top + r.height / 2;
  const curves = () => [...clip().matchAll(/A\s*([\d.]+)/g)].map((m) => +m[1]).filter((r) => r >= 20).length;
  // Two curves each side of the bite, plus the bar's round corners: two at an end, four in the middle.
  for (const [n, expected] of [[0, 4], [1, 8], [2, 4]]) {
    await userEvent.click(tabs()[n]);
    await pause(700);
    expect(Math.abs(bite().left - tabs()[n].getBoundingClientRect().left)).toBeLessThan(1);
    expect(Math.abs(bite().height - list.height)).toBeLessThan(1);
    expect(curves()).toBe(expected);
    for (const t of tabs()) expect(Math.abs(middle(t.getBoundingClientRect()) - middle(list))).toBeLessThan(1);
  }
});

test('menu: opens from the keyboard, runs an item and gives focus back', async () => {
  const onSelect = vi.fn();
  await render(
    <NotchMenu>
      <NotchMenuTrigger asChild><NotchButton shape="circle" aria-label="Menu">+</NotchButton></NotchMenuTrigger>
      <NotchMenuContent><NotchMenuItem onSelect={onSelect}>Rename</NotchMenuItem></NotchMenuContent>
    </NotchMenu>,
  );
  const button = host.querySelector('button')!;
  button.focus();
  await userEvent.keyboard('{Enter}');
  await vi.waitFor(() => expect(document.querySelector('[role=menuitem]')).toBeTruthy());
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(document.activeElement).toBe(button));
});

test('button: asChild keeps the link, and it never submits a form by accident', async () => {
  await render(<><NotchButton asChild><a href="/x">Go</a></NotchButton><NotchButton>Stay</NotchButton></>);
  expect(host.querySelector('a')!.className).toContain('rounded-(--notch-control-radius)');
  expect(host.querySelector('a')!.hasAttribute('type')).toBe(false);
  expect(host.querySelector('button')!.type).toBe('button');
});

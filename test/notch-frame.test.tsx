import * as React from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { buildNotchPath } from '@/registry/notch/lib/build-notch-path';
import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchFrame, NotchPanel, NotchSlot, useNotchFrame } from '@/registry/notch/ui/notch-frame';
import { frames } from './fixtures';
import './styles.css';

let root: Root | undefined;
let host: HTMLElement;

async function render(ui: React.ReactNode) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  root.render(<React.StrictMode>{ui}</React.StrictMode>);
  await vi.waitFor(() => expect(outline()).toBeTruthy());
  await asleep();
}
afterEach(() => {
  root?.unmount();
  root = undefined;
  host?.remove();
  document.documentElement.removeAttribute('style');
});

const get = (id: string) => document.getElementById(id)!;
const outline = (frame: ParentNode = document) =>
  frame.querySelector('[data-slot=notch-frame] > svg path, :scope > svg path')?.getAttribute('d') ?? '';
const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
/** Long enough for the tracker to stop watching, so a test proves what wakes it. */
const asleep = () => pause(300);
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** What the outline should be for where the slots really are right now. */
function expected(frame: Element = document.querySelector('[data-slot=notch-frame]')!, options = {}) {
  const box = frame.getBoundingClientRect();
  const controls = [...frame.querySelectorAll('[data-slot=notch-slot]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left - box.left, top: r.top - box.top, right: r.right - box.left, bottom: r.bottom - box.top };
  });
  return buildNotchPath(box.width, box.height, controls, { frame: 10, gap: 8, radius: 22, ...options })!;
}
function expectSame(actual: string, wanted: string, within = 0.11) {
  const a = numbers(actual), b = numbers(wanted);
  expect(a.length, `${actual}\n${wanted}`).toBe(b.length);
  const worst = Math.max(...a.map((n, i) => Math.abs(n - b[i])));
  expect(worst, `${actual}\n${wanted}`).toBeLessThanOrEqual(within);
}
const settled = (options = {}) =>
  vi.waitFor(() => expectSame(outline(), expected(undefined, options)), { timeout: 1500 });

describe('draws the simulator’s frames from real elements', () => {
  for (const f of frames) {
    test(f.name, async () => {
      const { width, height } = f.viewport;
      await page.viewport(1440, 915);
      const phone = f.size === 'phone' ? { '--notch-thickness': '6px', '--notch-gap': '5px' } : {};
      await render(
        <NotchFrame style={{ width, height, ...phone } as React.CSSProperties}>
          {f.controls.map((c, i) => (
            <NotchSlot key={i} className="block" style={{ left: c.left, top: c.top, width: c.right - c.left, height: c.bottom - c.top }} />
          ))}
        </NotchFrame>,
      );
      expectSame(outline(), f.path);
    });
  }
});

const Basic = ({ children }: { children?: React.ReactNode }) => (
  <NotchFrame id="frame" style={{ width: 800, height: 500 }}>
    <NotchPanel><button id="inside">Panel</button></NotchPanel>
    <NotchSlot id="a" placement="top-left"><div id="a-box" style={{ width: 120, height: 48 }} /></NotchSlot>
    {children}
  </NotchFrame>
);

describe('follows its slots', () => {
  test('every placement puts the slot in the frame', async () => {
    const all = ['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left'] as const;
    await render(
      <NotchFrame style={{ width: 900, height: 600 }}>
        {all.map((p) => <NotchSlot key={p} id={p} placement={p}><div style={{ width: 50, height: 50 }} /></NotchSlot>)}
      </NotchFrame>,
    );
    const at = (id: string) => { const r = get(id).getBoundingClientRect(), f = host.firstElementChild!.getBoundingClientRect(); return [r.left - f.left, r.top - f.top]; };
    expect(all.map(at)).toEqual([[10, 10], [425, 10], [840, 10], [840, 275], [840, 540], [425, 540], [10, 540], [10, 275]]);
    await settled();
  });

  test('stays on a control all the way through a transition', async () => {
    await render(<Basic />);
    await settled();
    const box = get('a-box');
    box.style.transition = 'width 300ms linear';
    box.getBoundingClientRect();
    box.style.width = '320px';
    const widths = new Set<number>();
    const off = (a: string, b: string) => {
      const x = numbers(a), y = numbers(b);
      return x.length === y.length ? Math.max(...x.map((n, i) => Math.abs(n - y[i]))) : Infinity;
    };
    let previous = expected(), worst = 0;
    for (const end = performance.now() + 300; performance.now() < end;) {
      await nextFrame();
      await Promise.resolve();
      widths.add(Math.round(box.getBoundingClientRect().width));
      const now = expected();
      // Never more than one frame behind, counted in frames, not pixels: a slow
      // machine drops frames, which makes each one move further.
      worst = Math.max(worst, Math.min(off(outline(), now), off(outline(), previous)));
      previous = now;
    }
    expect(widths.size).toBeGreaterThan(5);
    expect(worst).toBeLessThanOrEqual(0.11);
    await settled();
  });

  test('sees a slot slide without changing size', async () => {
    await render(<Basic />);
    get('a').style.transition = 'left 200ms';
    get('a').style.left = '300px';
    await pause(350);
    expect(get('a').getBoundingClientRect().left - get('frame').getBoundingClientRect().left).toBe(300);
    expectSame(outline(), expected());
  });

  test('sees a jump with no transition', async () => {
    await render(<Basic />);
    get('a').style.left = '300px';
    await settled();
  });

  test('sees a transition started from outside the frame', async () => {
    await render(
      <><style>{'.slide{transition:left 200ms} .moved .slide{left:300px}'}</style>
        <NotchFrame style={{ width: 800, height: 500 }}>
          <NotchSlot id="a" className="slide" style={{ top: 10 }}><div style={{ width: 90, height: 48 }} /></NotchSlot>
        </NotchFrame></>,
    );
    get('a').style.left = '';
    host.insertAdjacentHTML('beforeend', '<style>.slide{left:10px}</style>');
    await asleep();
    const before = outline();
    host.classList.add('moved');
    await vi.waitFor(() => expect(outline()).not.toBe(before));
    await pause(400);
    expectSame(outline(), expected());
  });

  test('sees content grow inside a slot added later', async () => {
    let add!: (on: boolean) => void;
    const Late = () => {
      const [on, set] = React.useState(false);
      add = set;
      return on && <NotchSlot placement="top-right"><span id="label">Hi</span></NotchSlot>;
    };
    await render(<Basic><Late /></Basic>);
    add(true);
    await asleep();
    const before = outline();
    get('label').textContent = 'A much longer label than before';
    await vi.waitFor(() => expect(outline()).not.toBe(before));
    await settled();
  });

  test('container resize, slots added, hidden and removed', async () => {
    let show!: (n: number) => void;
    const Extra = () => {
      const [n, set] = React.useState(0);
      show = set;
      return n > 0 && <NotchSlot id="b" placement="bottom" hidden={n === 2}><div style={{ width: 200, height: 60 }} /></NotchSlot>;
    };
    await render(<Basic><Extra /></Basic>);
    const before = outline();
    show(1);
    await vi.waitFor(() => expect(outline()).not.toBe(before));
    await settled();
    show(2);
    await vi.waitFor(() => expect(outline()).toBe(before));
    show(0);
    get('frame').style.width = '600px';
    await vi.waitFor(() => expect(outline()).toContain('H600'));
    await settled();
  });

  test('changing a token redraws, in any CSS unit', async () => {
    await render(<Basic />);
    document.documentElement.style.setProperty('--notch-gap', '1rem');
    await settled({ gap: 16 });
    await asleep();
    document.documentElement.style.setProperty('--notch-radius', 'calc(1rem - 4px)');
    await settled({ gap: 16, radius: 12 });
    await asleep();
    document.documentElement.style.setProperty('--notch-thickness', '14px');
    await settled({ frame: 14, gap: 16, radius: 12 });
  });

  test('update() catches a move nothing else can see', async () => {
    let update!: () => void;
    const Grab = () => { update = useNotchFrame().update; return null; };
    await render(
      <NotchFrame style={{ width: 800, height: 500 }}>
        <div style={{ position: 'absolute', display: 'flex', left: 200, top: 10 }}>
          <div id="spacer" style={{ width: 10 }} />
          <NotchSlot className="static"><div style={{ width: 80, height: 40 }} /></NotchSlot>
        </div>
        <Grab />
      </NotchFrame>,
    );
    await pause(300);
    get('spacer').style.width = '150px';
    update();
    await settled();
  });
});

describe('curves with its controls', () => {
  const radii = () => new Set([...outline().matchAll(/A([\d.]+),/g)].map((m) => Number(m[1])));
  const one = (children: React.ReactNode, className = '') => (
    <NotchFrame style={{ width: 800, height: 500 }}>
      <NotchSlot id="a" placement="bottom" className={className}>{children}</NotchSlot>
    </NotchFrame>
  );

  test('a pill inside a slot: its radius plus the gap', async () => {
    await render(one(<button style={{ width: 160, height: 52, borderRadius: 999 }} />));
    expect(radii()).toEqual(new Set([22, 34]));
  });

  test('a rounded slot, in percent', async () => {
    await render(one(<i style={{ width: 60, height: 60 }} />, 'rounded-[50%]'));
    expect(radii()).toEqual(new Set([22, 38]));
  });

  test('a square control gets a tight corner, and plain text keeps the frame radius', async () => {
    await render(one(<b style={{ width: 160, height: 52, background: 'red' }} />));
    expect(radii()).toEqual(new Set([22, 8]));
    root!.unmount();
    host.remove();
    await render(one(<span style={{ width: 160, height: 52 }}>Title</span>));
    expect(radii()).toEqual(new Set([22]));
  });

  test('each end follows the control there, and a changed radius is noticed', async () => {
    await render(one(<><b id="left" style={{ width: 80, height: 52, borderRadius: 10 }} /><b style={{ width: 80, height: 52, borderRadius: 26 }} /></>));
    expect(radii()).toEqual(new Set([22, 18, 34]));
    get('left').style.borderRadius = '20px';
    await vi.waitFor(() => expect(radii()).toEqual(new Set([22, 28, 34])));
  });

  test('buttons squared off with --notch-control-radius, set outside the frame', async () => {
    await render(one(<NotchButton>Go</NotchButton>));
    expect(radii()).toEqual(new Set([22, 34]));
    // Nothing in the frame moves or changes: only the token on the page.
    document.documentElement.style.setProperty('--notch-control-radius', '0px');
    await vi.waitFor(() => expect(radii()).toEqual(new Set([22, 8])));
  });
});

describe('is safe to use', () => {
  test('two frames on a page only see their own slots', async () => {
    const one = (id: string, w: number) => (
      <NotchFrame id={id} style={{ width: 400, height: 300 }}>
        <NotchSlot placement="top-right"><div style={{ width: w, height: 40 }} /></NotchSlot>
      </NotchFrame>
    );
    await render(<>{one('one', 60)}{one('two', 160)}</>);
    for (const id of ['one', 'two']) expectSame(outline(get(id)), expected(get(id)));
    expect(outline(get('one'))).not.toBe(outline(get('two')));
  });

  test('is right inside a scaled parent', async () => {
    await render(<Basic />);
    const flat = outline();
    root!.unmount();
    host.remove();
    await render(<div style={{ transform: 'scale(0.5)', transformOrigin: '0 0' }}><Basic /></div>);
    expect(get('frame').getBoundingClientRect().width).toBe(400);
    expectSame(outline(), flat);
  });

  test('sleeps when nothing moves, even with a spinner in a slot', async () => {
    await render(
      <Basic>
        <NotchSlot placement="top-right"><div className="size-10 animate-spin rounded-full" /></NotchSlot>
      </Basic>,
    );
    await pause(500);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    await pause(500);
    get('inside').style.width = '300px'; // panel content is not a slot
    await pause(200);
    expect(raf).not.toHaveBeenCalled();
    raf.mockRestore();
  });

  test('the outline never blocks the panel', async () => {
    await render(<Basic />);
    const r = get('inside').getBoundingClientRect();
    const centre: [number, number] = [get('frame').getBoundingClientRect().left + 400, get('frame').getBoundingClientRect().top + 250];
    expect(r.width).toBeGreaterThan(0);
    expect((document.elementFromPoint(...centre) as HTMLElement).dataset.slot).toBe('notch-panel');
    expect(host.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  test('renders on the server and hydrates without warnings', async () => {
    const { renderToString } = await import('react-dom/server');
    const html = renderToString(<Basic />);
    expect(html).toContain('notch-panel');
    const errors = vi.spyOn(console, 'error');
    host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    root = hydrateRoot(host, <Basic />);
    await vi.waitFor(() => expect(outline()).toBeTruthy());
    await settled();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test('forwards refs and props', async () => {
    const frame = React.createRef<HTMLDivElement>(), slot = React.createRef<HTMLDivElement>();
    await render(<NotchFrame ref={frame} aria-label="Workspace" style={{ width: 400, height: 300 }}><NotchSlot ref={slot} /></NotchFrame>);
    expect(frame.current!.getAttribute('aria-label')).toBe('Workspace');
    expect(slot.current!.dataset.slot).toBe('notch-slot');
  });
});

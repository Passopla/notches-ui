import { buildPanelPath, type ControlRect } from '@/registry/notch/lib/build-notch-path';

/** Frames with no movement before the tracker goes back to sleep. */
const SETTLE_FRAMES = 10;

export interface TrackerElements {
  /** Everything that can move a slot happens inside this element. */
  root: HTMLElement;
  /** The box the outline is drawn in. */
  box: Element;
  /** Hidden box sized thickness x gap, so CSS resolves the tokens to pixels. */
  edgeProbe: HTMLElement;
  /** Hidden box sized radius x control radius, so a change to either is noticed. */
  radiusProbe: HTMLElement;
  /** Receives the panel shape as an SVG path whenever it changes. */
  draw(panel: string, width: number, height: number): void;
}

export interface NotchTracker {
  register(slot: HTMLElement): () => void;
  mount(elements: TrackerElements): () => void;
  /** Re-measure now, for movement nothing else can see. */
  update(): void;
}

const px = (value: string) => parseFloat(value) || 0;

/** Clockwise from the top left, like the CSS shorthand. */
const corners = [
  { radius: 'borderTopLeftRadius', x: 'left', y: 'top' },
  { radius: 'borderTopRightRadius', x: 'right', y: 'top' },
  { radius: 'borderBottomRightRadius', x: 'right', y: 'bottom' },
  { radius: 'borderBottomLeftRadius', x: 'left', y: 'bottom' },
] as const;

/**
 * How round a slot looks at one corner. A slot is often just a wrapper, so this
 * looks inside it for whatever is actually drawn there. Undefined if nothing is,
 * as with plain text.
 */
function cornerRadius(slot: Element, corner: (typeof corners)[number]): number | undefined {
  const at = slot.getBoundingClientRect();
  let element: Element | undefined = slot;
  while (element) {
    const style = getComputedStyle(element);
    const radius = style[corner.radius].split(' ')[0];
    if (px(radius)) return radius.endsWith('%') ? (px(radius) / 100) * px(style.width) : px(radius);
    const painted = style.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\)|.*\/ 0\))$/.test(style.backgroundColor);
    if (painted) return 0; // a square control
    element = [...element.children].find((child) => {
      const r = child.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && Math.abs(r[corner.x] - at[corner.x]) < 1 && Math.abs(r[corner.y] - at[corner.y]) < 1;
    });
  }
  return undefined;
}

/**
 * Keeps an outline on its slots. It sleeps until something could have
 * moved, follows along every animation frame while it does, then sleeps again.
 */
export function createNotchTracker(): NotchTracker {
  const slots = new Set<HTMLElement>();
  let elements: TrackerElements | null = null;
  let sizes: ResizeObserver | null = null;
  let raf = 0;
  let still = 0;
  let lastKey = '';

  /** Returns whether anything moved since the last call. */
  function measure(): boolean {
    if (!elements) return false;
    const { edgeProbe, radiusProbe } = elements;
    const box = elements.box.getBoundingClientRect();
    const boxStyle = getComputedStyle(elements.box);
    const width = px(boxStyle.width), height = px(boxStyle.height);
    if (!width || !height || !box.width || !box.height) return false; // not on screen

    // Boxes come back in screen pixels: undo any scale on the frame's ancestors.
    const sx = box.width / width, sy = box.height / height;
    const controls: ControlRect[] = [];
    for (const slot of slots) {
      const r = slot.getBoundingClientRect();
      controls.push({
        left: (r.left - box.left) / sx,
        top: (r.top - box.top) / sy,
        right: (r.right - box.left) / sx,
        bottom: (r.bottom - box.top) / sy,
        corners: corners.map((corner) => cornerRadius(slot, corner)),
      });
    }
    const edge = getComputedStyle(edgeProbe);
    const options = {
      frame: px(edge.width),
      gap: px(edge.height),
      radius: px(getComputedStyle(radiusProbe).width),
    };

    const key = JSON.stringify([width, height, options, controls]);
    if (key === lastKey) return false;
    lastKey = key;
    const panel = buildPanelPath(width, height, controls, options);
    if (panel) elements.draw(panel, width, height); // no room for a panel: keep the last good frame
    return true;
  }

  function tick() {
    still = measure() ? 0 : still + 1;
    raf = still < SETTLE_FRAMES ? requestAnimationFrame(tick) : 0;
  }

  function wake() {
    still = 0;
    if (!raf && elements) raf = requestAnimationFrame(tick);
  }

  const movesASlot = (target: Node) => {
    for (const slot of slots) if (target.contains(slot) || slot.contains(target)) return true;
    return false;
  };
  const onMotion = (event: Event) => {
    if (movesASlot(event.target as Node)) wake();
  };

  return {
    register(slot) {
      slots.add(slot);
      sizes?.observe(slot, { box: 'border-box' }); // also reports once straight away
      return () => {
        slots.delete(slot);
        sizes?.unobserve(slot);
        wake();
      };
    },

    mount(next) {
      elements = next;
      const { root, box, edgeProbe, radiusProbe } = next;
      sizes = new ResizeObserver(wake);
      for (const el of [box, edgeProbe, radiusProbe, ...slots]) sizes.observe(el, { box: 'border-box' });

      // Classes and inline styles move slots without resizing them.
      const attributes = new MutationObserver((records) => {
        if (records.some((r) => movesASlot(r.target))) wake();
      });
      attributes.observe(root, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'data-state'],
      });

      const motion = ['transitionstart', 'transitionend', 'transitioncancel', 'animationstart', 'animationend', 'animationcancel'];
      for (const type of motion) root.addEventListener(type, onMotion);
      measure(); // before first paint
      wake();

      return () => {
        cancelAnimationFrame(raf);
        raf = 0;
        lastKey = '';
        sizes?.disconnect();
        sizes = null;
        attributes.disconnect();
        for (const type of motion) root.removeEventListener(type, onMotion);
        elements = null;
      };
    },

    update: wake,
  };
}

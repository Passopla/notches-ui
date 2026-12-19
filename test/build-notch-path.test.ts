import assert from 'node:assert/strict';
import { describe, test } from 'vitest';
import { buildNotchPath, NOTCH_SIZES, type ControlRect } from '@/registry/notch/lib/build-notch-path';
import { frames } from './fixtures';
import { contains, distance, panelPolygon, type Point } from './outline';

const box = (left: number, top: number, width: number, height: number): ControlRect =>
  ({ left, top, right: left + width, bottom: top + height });
const sides = (c: ControlRect): Point[] => {
  const x = (c.left + c.right) / 2, y = (c.top + c.bottom) / 2;
  return [[x, c.top], [c.right, y], [x, c.bottom], [c.left, y]];
};
const polygon = (w: number, h: number, controls: ControlRect[]) => {
  const path = buildNotchPath(w, h, controls);
  assert(path);
  return panelPolygon(path);
};

describe('matches the simulator', () => {
  for (const f of frames) {
    const { width, height } = f.viewport;
    const visible = f.controls.filter((c) => c.right > c.left);
    const { gap } = NOTCH_SIZES[f.size];

    test(`${f.name}: same outline`, () => {
      assert.equal(buildNotchPath(width, height, f.controls, NOTCH_SIZES[f.size]), f.path);
    });

    test(`${f.name}: every control sits in the frame, clear of the panel`, () => {
      const panel = panelPolygon(buildNotchPath(width, height, f.controls, NOTCH_SIZES[f.size])!);
      assert.ok(contains(panel, [width / 2, height / 2]));
      for (const p of visible.flatMap(sides)) {
        assert.ok(!contains(panel, p), `${p} is under the panel`);
        assert.ok(distance(panel, p) >= gap - 0.1, `${p} is too close to the panel`);
      }
    });
  }
});

describe('single notches', () => {
  test('no controls: a plain rounded panel', () => {
    assert.equal(
      buildNotchPath(400, 300, []),
      'M0,0 H400 V300 H0 Z M32,10 L368,10 A22,22 0 0 1 390,32 L390,268 A22,22 0 0 1 368,290'
      + ' L32,290 A22,22 0 0 1 10,268 L10,32 A22,22 0 0 1 32,10 Z',
    );
  });

  const middle = {
    top: box(350, 10, 100, 50),
    right: box(740, 250, 50, 100),
    bottom: box(350, 540, 100, 50),
    left: box(10, 250, 50, 100),
  };
  for (const [edge, control] of Object.entries(middle)) {
    test(`${edge} edge dips around a control and nowhere else`, () => {
      const panel = polygon(800, 600, [control]);
      for (const p of sides(control)) assert.ok(!contains(panel, p));
      for (const [other, c] of Object.entries(middle)) {
        if (other !== edge) assert.ok(sides(c).some((p) => contains(panel, p)), `${other} was cut too`);
      }
    });
  }

  test('a control in a corner cuts the corner away', () => {
    const panel = polygon(800, 600, [box(10, 10, 52, 52)]);
    assert.ok(!contains(panel, [58, 58]));
    assert.ok(contains(panel, [100, 30]));
    assert.ok(contains(panel, [30, 100]));
  });

  test('the notch deepens with its control', () => {
    for (const h of [50, 90]) {
      const panel = polygon(800, 600, [box(350, 10, 100, h)]);
      assert.ok(Math.abs(distance(panel, [400, 10 + h]) - 8) < 0.1);
    }
  });
});

describe('rounded controls', () => {
  const gapAround = (r: number, place: ControlRect) => {
    const path = buildNotchPath(800, 600, [{ ...place, corners: [r, r, r, r] }]);
    assert(path);
    const panel = panelPolygon(path);
    // Points on the control's own curves, every 15 degrees, on all four corners.
    const points: Point[] = [];
    for (const [cx, cy, from] of [
      [place.left + r, place.top + r, 180], [place.right - r, place.top + r, 270],
      [place.right - r, place.bottom - r, 0], [place.left + r, place.bottom - r, 90],
    ]) for (let a = from; a <= from + 90; a += 15) points.push([cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]);
    return points.map((p) => distance(panel, p));
  };

  for (const [name, w, h, r] of [['pill', 140, 52, 26], ['circle', 52, 52, 26], ['tall pill', 52, 144, 26], ['card', 176, 96, 22], ['barely rounded', 120, 60, 6]] as const) {
    for (const [edge, place] of Object.entries({
      top: box(300, 10, w, h), right: box(790 - w, 200, w, h), bottom: box(300, 590 - h, w, h), left: box(10, 200, w, h), corner: box(10, 10, w, h),
    })) {
      test(`${name}, ${edge}: the gap is never wider or narrower than 8 where the notch wraps it`, () => {
        const gaps = gapAround(r, place);
        assert.ok(Math.min(...gaps) >= 7.8, `narrowest ${Math.min(...gaps)}`);
        // The two corners facing into the panel (one, in a corner) are wrapped: 7 points each.
        const even = gaps.filter((g) => Math.abs(g - 8) < 0.25).length;
        assert.ok(even >= (edge === 'corner' ? 7 : 14), `${even} points have an even gap: ${gaps.map((g) => g.toFixed(1))}`);
      });
    }
  }

  test('each corner can differ', () => {
    const path = buildNotchPath(800, 600, [{ ...box(300, 490, 200, 100), corners: [30, 0, 26, 26] }])!;
    assert.match(path, /A38,38 /);
    assert.match(path, /A8,8 /);
  });
});

describe('neighbouring notches', () => {
  // Gap between the two notches is the space between the controls less 2 x 8.
  test('closer than two radii: merged into one', () => {
    const panel = polygon(800, 600, [box(250, 10, 100, 50), box(400, 10, 100, 50)]);
    assert.ok(!contains(panel, [375, 40]));
  });

  test('two radii apart or more: the panel comes up between them', () => {
    const panel = polygon(800, 600, [box(250, 10, 100, 50), box(410, 10, 100, 50)]);
    assert.ok(contains(panel, [380, 40]));
  });

  test('different depths bridge at the shallower one', () => {
    const panel = polygon(800, 600, [box(250, 10, 100, 90), box(400, 10, 100, 50)]);
    assert.ok(!contains(panel, [375, 60]));
    assert.ok(contains(panel, [375, 75]));
  });
});

describe('options and edge cases', () => {
  const control = box(350, 10, 100, 50);

  test('order of controls does not matter', () => {
    for (const f of frames) {
      const { width, height } = f.viewport;
      assert.equal(
        buildNotchPath(width, height, [...f.controls].reverse(), NOTCH_SIZES[f.size]), f.path, f.name);
    }
  });

  test('frame, gap and radius can be set one at a time', () => {
    assert.equal(buildNotchPath(800, 600, [control]), buildNotchPath(800, 600, [control], NOTCH_SIZES.wide));
    assert.match(buildNotchPath(800, 600, [], { frame: 20 })!, /M42,20 /);
    assert.match(buildNotchPath(800, 600, [], { radius: 0 })!, /M10,10 /);
    assert.match(buildNotchPath(800, 600, [control], { gap: 12 })!, /,72 /);
  });

  test('a hidden control (no size) cuts nothing', () => {
    assert.equal(buildNotchPath(800, 600, [box(0, 0, 0, 0)]), buildNotchPath(800, 600, []));
  });

  test('inputs are not changed', () => {
    const controls = [Object.freeze({ ...control })];
    buildNotchPath(800, 600, Object.freeze(controls));
  });

  test('no room for a panel: null, not a broken shape', () => {
    assert.equal(buildNotchPath(0, 0, []), null);
    assert.equal(buildNotchPath(15, 15, []), null);
    assert.equal(buildNotchPath(60, 200, [box(10, 0, 40, 30), box(5, 60, 50, 90)]), null);
  });
});

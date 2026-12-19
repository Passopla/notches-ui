import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { contrast, contrastPairs, themes } from '@/registry/themes';

for (const theme of themes) for (const mode of ['light', 'dark'] as const) {
  test(`${theme.title} ${mode} meets WCAG AA`, () => {
    const failing = contrastPairs
      .map((p) => ({ ...p, ratio: contrast(theme[mode][p.text], theme[mode][p.on]) }))
      .filter((p) => p.ratio < p.min)
      .map((p) => `${p.label}: ${p.ratio.toFixed(2)} of ${p.min}`);
    assert.deepEqual(failing, []);
  });
}

test('notch.css starts out as the Mono theme', () => {
  const css = readFileSync('registry/notch/styles/notch.css', 'utf8');
  const [light, dark] = [css.slice(css.indexOf(':root {'), css.indexOf('.dark {')), css.slice(css.indexOf('.dark {'), css.indexOf('@media'))];
  for (const [block, colors] of [[light, themes[0].light], [dark, themes[0].dark]] as const) {
    for (const [name, value] of Object.entries(colors)) assert.ok(block.includes(`--notch-${name}: ${value};`), `${name} ${value}`);
  }
});

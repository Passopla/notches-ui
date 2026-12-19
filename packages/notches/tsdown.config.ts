import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'tsdown';

// fileURLToPath, not .pathname: handles drive letters and decodes spaces (%20).
const alias = { '@': fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '') };

export default defineConfig([
  {
    entry: { index: 'src/index.ts' },
    platform: 'browser',
    alias,
    dts: true,
    clean: true,
    // Bundling drops the directives in the source files, so put one back on top.
    banner: { js: "'use client';" },
    onSuccess() {
      const css = readFileSync('../../registry/notch/styles/notch.css', 'utf8');
      // Lets Tailwind find the classes used inside the package.
      writeFileSync('dist/notch.css', `@source "./index.js";\n\n${css}`);
    },
  },
  // No banner, so it can also run on the server.
  { entry: { geometry: 'src/geometry.ts' }, platform: 'neutral', alias, dts: true, clean: false },
  { entry: { cli: 'src/cli.ts' }, platform: 'node', alias, dts: false, clean: false },
]);

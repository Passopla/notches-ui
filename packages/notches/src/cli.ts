#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { version } from '../package.json';
import catalogData from '../../../generated/catalog.json';
import type { Catalog } from './catalog';

const catalog = catalogData as Catalog;
const site = (process.env.NOTCH_REGISTRY_URL ?? catalog.site).replace(/\/$/, '');
const [command, ...rest] = process.argv.slice(2);
const flags = rest.filter((a) => a.startsWith('-'));
const names = rest.filter((a) => !a.startsWith('-'));

const help = `notches ${version}

  npx notches list                 See every component, layout and theme
  npx notches add <name> [name…]   Copy them into this project
  npx notches theme <name>         Switch to a ready-made theme
  npx notches mcp                  Run the MCP server for your coding agent

  -y, --yes         Skip questions
  -o, --overwrite   Replace files you already have

Docs: ${site}/docs`;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** shadcn does the copying. Names and flags are checked first: this goes through a shell on Windows. */
function shadcnAdd(targets: string[]): never {
  const allowed = new Set(['-y', '--yes', '-o', '--overwrite']);
  const bad = flags.find((f) => !allowed.has(f));
  if (bad) fail(`Unknown option ${bad}\n\n${help}`);
  if (!/^https?:\/\/[\w.:/-]+$/.test(site)) fail(`NOTCH_REGISTRY_URL is not a web address: ${site}`);
  if (!existsSync('components.json')) fail('No components.json here. Run "npx shadcn@latest init" first, in the folder that holds your package.json.');
  const run = spawnSync('npx', ['--yes', 'shadcn@latest', 'add', ...targets, ...flags], { stdio: 'inherit', shell: process.platform === 'win32' });
  process.exit(run.status ?? 1);
}

function hasLicenceKey(): boolean {
  if (process.env.NOTCH_LICENSE_KEY) return true;
  return ['.env.local', '.env'].some((f) => existsSync(f) && /^\s*NOTCH_LICENSE_KEY\s*=\s*\S/m.test(readFileSync(f, 'utf8')));
}

/** Pro files need a key, which shadcn only sends for registries listed in components.json. */
function connectPro() {
  const file = resolve('components.json');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  const url = `${site}/r/pro/{name}.json`;
  if (config.registries?.['@notches-pro']?.url === url) return;
  config.registries = { ...config.registries, '@notches-pro': { url, headers: { 'X-License-Key': '${NOTCH_LICENSE_KEY}' } } };
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  console.log('Added @notches-pro to components.json');
}

switch (command) {
  case 'list': {
    const width = Math.max(...catalog.items.map((i) => i.name.length)) + 2;
    for (const kind of ['component', 'layout'] as const) {
      console.log(`\n${kind === 'component' ? 'Components' : 'Layouts'}`);
      for (const i of catalog.items.filter((x) => x.kind === kind)) console.log(`  ${i.name.padEnd(width)}${i.pro ? '[Pro] ' : ''}${i.text}`);
    }
    console.log(`\nThemes\n  ${catalog.themes.map((t) => t.name).join(', ')}`);
    break;
  }

  case 'add': {
    if (!names.length) fail(`Name at least one component.\n\n${help}`);
    const items = names.map((name) => catalog.items.find((i) => i.name === name)
      ?? fail(`Nothing called "${name}". Run "npx notches list" to see what there is.`));
    if (items.some((i) => i.pro)) {
      if (!hasLicenceKey()) fail(`${items.filter((i) => i.pro).map((i) => i.title).join(', ')} needs a licence. Put your key in .env.local as NOTCH_LICENSE_KEY, then run this again.`);
      if (existsSync('components.json')) connectPro();
    }
    shadcnAdd(items.map((i) => (i.pro ? `@notches-pro/${i.name}` : `${site}/r/${i.name}.json`)));
  }

  case 'theme': {
    const theme = catalog.themes.find((t) => t.name === names[0]);
    if (!theme) fail(`Choose a theme: ${catalog.themes.map((t) => t.name).join(', ')}`);
    shadcnAdd([`${site}/r/theme-${theme.name}.json`]);
  }

  case 'mcp': {
    if (process.stdin.isTTY) {
      console.log(`This is started by your coding agent, not by hand. To connect it:\n\n  claude mcp add notches -- npx -y notches mcp\n\nOther clients: ${site}/docs/agents`);
      break;
    }
    const [{ StdioServerTransport }, { createMcpServer }] = await Promise.all([
      import('@modelcontextprotocol/sdk/server/stdio.js'),
      import('./mcp'),
    ]);
    await createMcpServer(catalog, version).connect(new StdioServerTransport());
    break;
  }

  case '-v':
  case '--version':
    console.log(version);
    break;

  case undefined:
  case 'help':
  case '-h':
  case '--help':
    console.log(help);
    break;

  default:
    fail(`Unknown command "${command}"\n\n${help}`);
}

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { contrast, contrastPairs } from '../../../registry/themes';
import type { Catalog } from './catalog';

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a six-digit hex colour such as #ffc81f');
const reply = (text: string, isError = false) => ({ content: [{ type: 'text' as const, text }], isError });

/** The same read-only server runs locally over stdio and on the site over HTTP. */
export function createMcpServer(catalog: Catalog, version: string): McpServer {
  const server = new McpServer(
    { name: 'notches', version },
    {
      instructions:
        'React components for frames and tiles whose edges curve around the controls in them. '
        + 'Call list_components first, then get_component before writing code that uses one: its docs hold the props and usage rules.',
    },
  );
  const names = catalog.items.map((i) => i.name);
  const annotations = { readOnlyHint: true, openWorldHint: false };
  const unknown = (what: string, given: string, known: string[]) => reply(`No ${what} called "${given}". There is: ${known.join(', ')}.`, true);

  server.registerTool('list_components', {
    title: 'List components',
    description: 'List every component and ready-made layout, with what each is for.',
    inputSchema: { kind: z.enum(['component', 'layout']).optional().describe('Leave out for both') },
    annotations,
  }, ({ kind }) => reply(
    catalog.items
      .filter((i) => !kind || i.kind === kind)
      .map((i) => `- ${i.name} (${i.kind}${i.pro ? ', Pro' : ''}): ${i.text}`)
      .join('\n'),
  ));

  server.registerTool('get_component', {
    title: 'Get a component',
    description: 'Get one component: install command, props, usage rules, accessibility notes and examples. Optionally its source.',
    inputSchema: {
      name: z.string().describe(`One of: ${names.join(', ')}`),
      source: z.boolean().optional().describe('Also return the full source files. Only needed to edit or debug them.'),
    },
    annotations,
  }, ({ name, source }) => {
    const item = catalog.items.find((i) => i.name === name);
    if (!item) return unknown('component', name, names);
    if (!source) return reply(item.markdown);
    if (!item.source) return reply(`${item.markdown}\n\nThis is a Pro layout, so its source is only available with a licence key.`);
    return reply([item.markdown, ...item.source.map((f) => `## ${f.path}\n\n\`\`\`tsx\n${f.content}\n\`\`\``)].join('\n\n'));
  });

  server.registerTool('get_docs', {
    title: 'Get a docs page',
    description: 'Get a docs page.',
    inputSchema: { page: z.string().describe(`One of: ${catalog.docs.map((d) => `${d.slug} (${d.text})`).join('; ')}`) },
    annotations,
  }, ({ page }) => {
    const doc = catalog.docs.find((d) => d.slug === page);
    return doc ? reply(doc.markdown) : unknown('page', page, catalog.docs.map((d) => d.slug));
  });

  server.registerTool('get_theme', {
    title: 'Get a theme',
    description: 'Get the CSS variables and install command for a ready-made theme.',
    inputSchema: { name: z.string().describe(`One of: ${catalog.themes.map((t) => t.name).join(', ')}`) },
    annotations,
  }, ({ name }) => {
    const theme = catalog.themes.find((t) => t.name === name);
    if (!theme) return unknown('theme', name, catalog.themes.map((t) => t.name));
    return reply(`Install: ${theme.install}\n\nOr paste:\n\n\`\`\`css\n${theme.css}\`\`\``);
  });

  server.registerTool('check_contrast', {
    title: 'Check contrast',
    description: 'Check a set of theme colours against WCAG AA for every pair that carries text. Run it once for light and once for dark.',
    inputSchema: {
      frame: hex, panel: hex, 'panel-foreground': hex, control: hex, 'control-hover': hex, 'control-foreground': hex, 'control-hover-foreground': hex, accent: hex, 'accent-foreground': hex,
    },
    annotations,
  }, (colors) => {
    const results = contrastPairs.map((p) => ({ ...p, ratio: contrast(colors[p.text], colors[p.on]) }));
    const failing = results.filter((r) => r.ratio < r.min).length;
    return reply([
      failing ? `${failing} of ${results.length} pairs fail.` : `All ${results.length} pairs pass.`,
      ...results.map((r) => `- ${r.ratio < r.min ? 'FAIL' : 'pass'}: ${r.label} (--notch-${r.text} on --notch-${r.on}) is ${(Math.floor(r.ratio * 100) / 100).toFixed(2)}, needs ${r.min}`),
    ].join('\n'));
  });

  return server;
}

/** Colour presets. Every pair is checked for contrast in test/themes.test.ts. */
export interface ThemeColors {
  frame: string;
  panel: string;
  'panel-foreground': string;
  control: string;
  'control-hover': string;
  'control-foreground': string;
  'control-hover-foreground': string;
  accent: string;
  'accent-foreground': string;
}
export interface Theme {
  name: string;
  title: string;
  light: ThemeColors;
  dark: ThemeColors;
}

const colors = (
  frame: string, panel: string, panelForeground: string,
  control: string, controlHover: string, controlForeground: string,
  accent: string, accentForeground: string,
  /** Text on a hovered control. Leave out to keep the text colour as it is. */
  controlHoverForeground = controlForeground,
): ThemeColors => ({
  frame, panel, 'panel-foreground': panelForeground,
  control, 'control-hover': controlHover, 'control-foreground': controlForeground, 'control-hover-foreground': controlHoverForeground,
  accent, 'accent-foreground': accentForeground,
});

// Apart from Mono, a hovered control swaps its two colours.
export const themes: Theme[] = [
  {
    // Its accent is the panel colour, so on a panel anything in the accent needs an outline.
    name: 'mono',
    title: 'Mono',
    light: colors('#09090b', '#f9fafb', '#09090b', '#ffffff', '#e4e4e7', '#09090b', '#f9fafb', '#09090b'),
    dark: colors('#ffffff', '#000000', '#fafafa', '#09090b', '#27272a', '#ffffff', '#09090b', '#ffffff'),
  },
  {
    // One red. Dark only swaps the panel: softer text in this red is too faint on black, so it is white there.
    name: 'signal',
    title: 'Signal',
    light: colors('#eb0000', '#ffffff', '#eb0000', '#ffffff', '#eb0000', '#eb0000', '#fcfcfc', '#eb0000', '#ffffff'),
    dark: colors('#eb0000', '#0d0d0d', '#ffffff', '#ffffff', '#eb0000', '#eb0000', '#fcfcfc', '#eb0000', '#ffffff'),
  },
  {
    name: 'taxi',
    title: 'Taxi',
    light: colors('#ffc81f', '#fffdf6', '#17140a', '#17140a', '#fffdf6', '#fffdf6', '#b3261e', '#ffffff', '#17140a'),
    dark: colors('#ffc81f', '#12110d', '#fbf6e6', '#17140a', '#fffdf6', '#fffdf6', '#ff6a5c', '#17140a', '#17140a'),
  },
  {
    name: 'jacaranda',
    title: 'Jacaranda',
    light: colors('#957cd8', '#faf8ff', '#1f1636', '#1f1636', '#faf8ff', '#faf8ff', '#2f7d4f', '#ffffff', '#1f1636'),
    dark: colors('#a78ce8', '#140e24', '#f3eeff', '#1f1636', '#faf8ff', '#faf8ff', '#8fe0a8', '#140e24', '#1f1636'),
  },
  {
    // Electric blue, yellow controls and a hot pink accent.
    name: 'starburst',
    title: 'Starburst',
    light: colors('#3d3dff', '#fbfdeb', '#16161a', '#eeff41', '#16161a', '#16161a', '#ff6ef0', '#16161a', '#eeff41'),
    dark: colors('#4a4aff', '#121216', '#f4f6e1', '#eeff41', '#121216', '#121216', '#ff6ef0', '#121216', '#eeff41'),
  },
  {
    // Graphite and warm grey, with highlighter-yellow controls.
    name: 'highlighter',
    title: 'Highlighter',
    light: colors('#5c5d58', '#e4e3de', '#1b1b19', '#eaff3d', '#1b1b19', '#1b1b19', '#eaff3d', '#1b1b19', '#eaff3d'),
    dark: colors('#3a3b37', '#141513', '#ecebe6', '#eaff3d', '#141513', '#141513', '#eaff3d', '#141513', '#eaff3d'),
  },
  {
    name: 'blueprint',
    title: 'Blueprint',
    light: colors('#1d4fd7', '#f6f9ff', '#0a1a44', '#ffffff', '#0a1a44', '#0a1a44', '#f6ff00', '#141414', '#ffffff'),
    dark: colors('#8fb1ff', '#071230', '#eaf0ff', '#0a1a44', '#ffffff', '#ffffff', '#ffb27a', '#071230', '#0a1a44'),
  },
];

/** Colour pairs that carry text or an icon, with the WCAG AA ratio each needs. */
export const contrastPairs: { label: string; text: keyof ThemeColors; on: keyof ThemeColors; min: number }[] = [
  { label: 'Text on the panel', text: 'panel-foreground', on: 'panel', min: 4.5 },
  { label: 'Text on a control', text: 'control-foreground', on: 'control', min: 4.5 },
  { label: 'Text on a hovered control', text: 'control-hover-foreground', on: 'control-hover', min: 4.5 },
  { label: 'Text on the accent', text: 'accent-foreground', on: 'accent', min: 4.5 },
  { label: 'Active tab on the frame', text: 'control', on: 'frame', min: 4.5 },
  { label: 'Control against the frame', text: 'control', on: 'frame', min: 3 },
];

export function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function themeCss({ light, dark }: Pick<Theme, 'light' | 'dark'>, shape: Record<string, string> = {}): string {
  const lines = (values: object) => Object.entries(values).map(([k, v]) => `  --notch-${k}: ${v};`).join('\n');
  return `:root {\n${lines({ ...light, ...shape })}\n}\n\n.dark {\n${lines(dark)}\n}\n`;
}

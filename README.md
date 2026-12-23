# Notches

React components with an edge that curves around whatever you put in it. Drop a button into the frame and the frame bends round it, like a notch.
https://ui.amanziconnexions.com

<img width="800" alt="Adding controls to the Notches home page and dragging them along the edge while the frame reshapes around them" src=".github/readme/home-play.gif" />

## What It Does

Notches draws the edge of a frame or a tile as one SVG path. Controls sit in slots along that edge, and the path cuts a smooth notch round each one: the corner of the notch follows the control's radius plus a gap, and notches that come too close merge into one. Move, resize or fold a control and the edge redraws.

### Blur

The main effect. Turn `--notch-blur` up from 0 and the frame's edge dissolves, smoothly or into grain, while the rest of the shape stays solid. `--notch-spread` sets how far it reaches and `--notch-grain` how noisy it is, from 0 for a smooth fade to 100 for noise. On the site, the Blur button turns it on.
<img width="1440" alt="The Notches home page with Blur on: the frame's edge dissolves into grain" src=".github/readme/home-blur.png" />

### Components

**Notch Frame**: a whole-screen frame with slots on its four sides and corners. The page scrolls underneath.

**Notch Tile**: the same edge on a card, for grids and bentos.

**Notch Button**, **Notch Tabs** and **Notch Menu**: controls shaped to sit in a notch.

**Notch Hover**: a separate feature built on Blur. With Blur on, a circle of blur follows the pointer inside the frame and blurs only the text, at the frame's own blur and grain. Hardest in the middle, gone at the rim. Set `--notch-blur-hover: 0` to keep Blur and turn this off.
<img width="960" alt="The Notches home page with Blur on, the pointer blurring the title" src=".github/readme/home-blur.gif" />

### Layouts

**Workspace**: a floor-plan app shell, with folding tools, a parts tray that pushes the frame up, undo, zoom and a menu. It is a Pro layout, so it is not in this repo.
<img width="1440" alt="The Workspace layout on a desktop" src=".github/readme/workspace-desktop.png" />
<img width="390" alt="The Workspace layout on a phone" src=".github/readme/workspace-mobile.png" />

**Example shops**: whole storefronts built with the components. This one is the furniture shop. The shops live on the site, not in this repo.
<img width="1440" alt="The furniture example shop" src=".github/readme/furniture.png" />

### Themes

Every colour comes from `--notch-*` CSS variables, so a theme is a short block of CSS. Each theme has a light and a dark side, and `registry/themes.ts` checks they pass WCAG AA contrast. Pick one, or make your own, at https://ui.amanziconnexions.com/themes

**Signal**
<img width="1440" alt="The home page in the Signal theme" src=".github/readme/theme-signal.png" />

**Highlighter**
<img width="1440" alt="The home page in the Highlighter theme" src=".github/readme/theme-highlighter.png" />

**Starburst**
<img width="1440" alt="The home page in the Starburst theme" src=".github/readme/theme-starburst.png" />

## Install

```bash
npx shadcn@latest add https://ui.amanziconnexions.com/r/notch-frame.json   # copy the source into your project
npm install notches                                 # or use the package
npx notches mcp                                     # or let your coding agent look it up
```

## Tech Stack

- **React 19** + **TypeScript**: components and types
- **Tailwind CSS 4**: styling, with the theme in CSS variables
- **Radix UI**: menus and tabs underneath
- **Vitest** with Playwright: geometry tests in Node, component tests in Chrome
- **tsdown**: builds the npm package
- **Model Context Protocol SDK**: `npx notches mcp`, so coding agents can read the docs

## Project Structure

```
registry/notch/
  ui/                        The components: frame, tile, button, tabs, menu, hover
  lib/build-notch-path.ts    Works out the edge: notches, corners and merges
  lib/notch-tracker.ts       Measures the controls and redraws when they move
  examples/                  Small examples of each component
  blocks/question-card.tsx   The free layout
  styles/notch.css           The --notch-* tokens
registry/themes.ts           The colour themes and their contrast checks
packages/notches/            The npm package: the library, npx notches and the MCP server
generated/catalog.json       The docs the CLI and MCP server answer from
test/                        Tests. fixtures/ holds control positions measured in a running app
```

## Running Locally

Prerequisites: Node.js (v22.12+) and Google Chrome for the browser tests, which run hidden.

```bash
npm install
npm test
```

### Other Commands

```bash
npm run typecheck        # TypeScript type checking
npm run build:package    # Build the npm package
```

## How It Works

Each slot reports its control's box to a tracker. `buildNotchPath` takes the frame's size and those boxes and returns one path: it walks the edge, and wherever a control sits it dips in, rounding the inner corner to the control's radius plus the gap and the outer corner to the frame's. Two notches closer than twice the radius join into one. The frame draws that path as an SVG, so it stays sharp at any size and can take a blur and grain from `--notch-blur` and `--notch-grain`.

This repo is exported from the private repo that also holds the site, so `generated/catalog.json` is built there. Issues and pull requests are welcome here.

## License

MIT, see [LICENSE](LICENSE). Notches Pro layouts are sold separately, are not in this repo and are not covered by the MIT licence.

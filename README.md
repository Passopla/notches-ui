# Notches

React components with an edge that curves around whatever you put in it.
Docs, live examples and themes: https://ui.amanziconnexions.com

```bash
npx shadcn@latest add https://ui.amanziconnexions.com/r/notch-frame.json   # copy the source into your project
npm install notches                                 # or use the package
npx notches mcp                                     # or let your coding agent look it up
```

## What is here
| Folder | Holds |
|---|---|
| `registry/notch/` | The components, their examples, the free layout and the tokens |
| `registry/themes.ts` | The colour themes and contrast checks |
| `packages/notches/` | The npm package: the library, `npx notches` and the MCP server |
| `generated/catalog.json` | The docs the CLI and MCP server answer from |
| `test/` | Tests. `fixtures/` holds control positions measured in a running app |

## Develop
Needs Node 22.12 or newer. The browser tests use Google Chrome, hidden.
```
npm install
npm test
npm run typecheck
npm run build:package
```

This repo is exported from the private repo that also holds the site, so
`generated/catalog.json` is built there. Issues and pull requests are welcome here.

## Licence
MIT, see [LICENSE](LICENSE). Notches Pro layouts are sold separately, are not in
this repo and are not covered by the MIT licence.

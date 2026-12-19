# notches

A React frame whose edge curves around the controls sitting in it.

```bash
npm install notches                     # use it as a package
npx notches add notch-frame             # or copy the source into your project
npx notches mcp                         # or let your coding agent look it up
```

```css
@import "tailwindcss";
@import "notches/notch.css";
```

```tsx
import { NotchButton, NotchFrame, NotchPanel, NotchSlot } from 'notches';

<NotchFrame className="h-dvh">
  <NotchPanel>Your app</NotchPanel>
  <NotchSlot placement="top-left"><NotchButton>Menu</NotchButton></NotchSlot>
</NotchFrame>
```

Needs React 18 or 19, and Tailwind CSS v4.

MIT licensed. Pro layouts are sold separately and are not in this package.

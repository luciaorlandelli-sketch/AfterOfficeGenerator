# After Hours: The Remote After-Office Generator

> Your team is spread across five time zones and nobody wants to do the maths.
> After Hours finds a slot that works for everyone, picks a fun theme and writes the invite.
> Organize an online after-office in under a minute — no login, no backend.

## Prerequisites

- **Node.js 20 LTS (20.19 or newer)** (an `.nvmrc` is included: run `nvm use` if you use nvm). Node 16 and 18 are not supported.
- npm (ships with Node).

## Getting started

```bash
npm install
npm run dev       # start the dev server, then open the URL it prints (usually http://localhost:5173)
```

The page opens with a 5-person demo team so you can try it instantly. Your team is saved in your browser's localStorage (`afterhours.team.v1`); "Reset to demo team" brings the demo back.

## Other scripts

```bash
npm run build     # type-check and build for production into dist/
npm run preview   # serve the production build locally
npm test          # run the unit tests (Vitest)
```

## Project structure

```
src/
  main.tsx                  entry point: font, global styles, state provider
  App.tsx                   the single page: header + the three numbered steps
  state.tsx                 shared contract: Participant, SelectedSlot, Theme, useAppState(), storage key
  index.css                 retro-arcade design system (CSS variables, buttons, inputs)
  data/cities.ts            curated city → IANA time zone list and location lookup
  components/
    TeamSetup.tsx           step 1: assemble your squad
    BestTimeFinder.tsx      step 2: find the golden hour (placeholder)
    ThemeGenerator.tsx      step 3: pick the vibe (placeholder)
    InviteBuilder.tsx       step 3: send the invite (placeholder)
```

Time zones (including daylight saving time) are handled with [Luxon](https://moment.github.io/luxon/). The pixel font (Press Start 2P) is bundled via `@fontsource`, so nothing loads from an external CDN.

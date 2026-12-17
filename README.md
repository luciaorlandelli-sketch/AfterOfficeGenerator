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

## Features

- **Share link**: "Copy share link" puts the squad, time and theme in the link's `#plan=…` part (never sent to a server). Opening it loads the plan, with a banner to go back to your own squad.
- **Countdown** to the party in the sticky status bar, then "LIVE NOW" during the hour.
- **Pick your own time**: besides the 4 suggestions, choose any date and time and see how it scores.
- **Invite formats**: Email, Slack (`*bold*`), Teams / Discord (`**bold**`) and Short, plus `.ics` download and a Google Calendar link.
- **Host mode**: a full-screen run-of-show (welcome, 10-min icebreaker, 30-min main activity, wrap-up) with a timer. Esc exits.
- **Sound and confetti**: chiptune bleeps (off by default, 🔇/🔊 in the status bar) and confetti when a slot suits everyone.
- **Theme locks**: 🔓 lock the icebreaker, main activity or dress code you like; Shuffle changes the rest.
- **Fair play tracker**: copying, downloading or sharing the invite records who had to sacrifice (localStorage `afterhours.sacrifices.v1`); next time, among equally good slots, the one that spares them ranks first.
- **Paste a whole list**: one player per line, `Ana, Madrid`, `Tom - Tokyo` or `Kai: Pacific/Auckland`.

## AI themes (optional)

The theme generator works out of the box with a built-in library of 20+ themes, mixed with extra icebreakers and props so Shuffle keeps giving new combinations. No key, no account and no network are needed.

If you want Claude to invent themes, open **AI themes** under the theme card and paste your own Anthropic API key:

- Get a key from the [Claude Console](https://platform.claude.com/) (API keys page). If you use the Anthropic CLI, `ant auth login` signs you in to the Console in the browser, where you can create one.
- The key is stored **only in your browser** (localStorage key `afterhours.anthropicKey.v1`) and sent only to Anthropic's API. It is never part of the repository or the build. **Clear key** removes it.
- With a key, Shuffle asks Claude (`claude-opus-5-5`) for a theme that suits your team size and differs from the current one; the card shows an **AI** tag. If anything goes wrong (invalid key, offline, refusal, no answer within 15 seconds, malformed reply), you get a built-in theme and a short notice instead.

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
  themeGenerator.ts         built-in theme mixer + optional Claude call with fallback
  data/cities.ts            curated city → IANA time zone list and location lookup
  data/themes.ts            built-in themes, extra icebreakers and props
  components/
    TeamSetup.tsx           step 1: assemble your squad
    BestTimeFinder.tsx      step 2: find the golden hour (placeholder)
    ThemeGenerator.tsx      step 3: pick the vibe (theme card, Shuffle, AI key setting)
    InviteBuilder.tsx       step 3: send the invite (placeholder)
```

Time zones (including daylight saving time) are handled with [Luxon](https://moment.github.io/luxon/). The pixel font (Press Start 2P) is bundled via `@fontsource`, so nothing loads from an external CDN.

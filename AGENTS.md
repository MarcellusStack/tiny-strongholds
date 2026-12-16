# AGENTS.md

## Web development

- Build one browser game for desktop and phones using Phaser 4, React, strict TypeScript and Vite. Follow [the tech stack](docs/tech-stack.md) and the active ticket. Use the local Phaser Core skill for scene and lifecycle work.
- React owns the canvas host and accessible HTML controls. Mount a single Phaser game, clean up listeners on unmount and preserve the world across resizes and ordinary rerenders.
- Keep seeded generation and turn rules in plain TypeScript independent of React and Phaser. Camera gestures, inspections, animation and background time never advance turns.
- Keep source under `src/` and tests under `tests/`. Preserve licensed artwork in the ignored root `assets/` directory. Import assets through Vite and retain relative production paths for embedded builds.

## Verification

- Run `npm run build`, `npm run lint` and `npm test`. See [README](README.md) for Chromium setup. Use Vitest for simulation rules and Playwright for browser journeys.
- Check mouse and touch, safe areas, 44 CSS pixel controls, canceled gestures and selection after rotation. Exercise 360 × 800, 390 × 844, both rotations and 1280 × 720. Report physical device checks separately from emulation.

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/` in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

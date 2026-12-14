# 06: Seeded world generation

**What to build:** Enter or reuse a seed to explore a reproducible 256 × 256 Hedgelands grid.

**Blocked by:** 03 Render isometric tiles

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Show the seed and allow a fresh start with the same or a new seed.
- [x] Generate 65,536 addressable tiles. Draw visible terrain without creating a display object for every offscreen tile.
- [x] Compare sampled locations across reloads, changed seeds and different exploration orders.
- [x] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.

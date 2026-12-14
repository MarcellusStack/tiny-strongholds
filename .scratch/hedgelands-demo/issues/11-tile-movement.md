# 11: Tile movement

**What to build:** Select a highlighted neighboring tile to walk in any of eight directions.

**Blocked by:** 10 Introduce the player

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Highlight legal destinations and prevent movement through water, mountains, solid obstacles and blocked diagonal corners.
- [x] Rejected inputs leave position intact. Each accepted gesture commits one move.
- [x] Test all directions, corners, map edges and rapid repeated taps.
- [x] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.

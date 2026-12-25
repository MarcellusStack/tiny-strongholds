# 14: Line of sight

**What to build:** Use elevated terrain to see farther while cover conceals distant tiles.

**Blocked by:** 13 Fog of war

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Daylight sight reaches seven tiles. Elevation adds four. Mountains, dense forest and buildings obstruct sight.
- [x] Recompute visible tiles on movement and retain previously discovered ground behind obstacles.
- [x] Test open ground, a ridge, an obstruction and the first tile beyond the sight limit.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

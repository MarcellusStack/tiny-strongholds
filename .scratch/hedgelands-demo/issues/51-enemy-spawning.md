# 51: Enemy spawning

**What to build:** Discover persistent zombies and wildlife while exploring.

**Blocked by:** 15 World turn simulation

**Status:** resolved

**Milestone:** 5 · Hedgelands demo

- [x] Spawn actors on legal tiles, reflect occupancy in movement and show them only when visible.
- [x] Preserve identity across turns and reloads. Keep the village spawn usable.
- [x] Test occupied tiles and offscreen actors returning to view.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

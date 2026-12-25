# 27: Forest regeneration

**What to build:** Revisit cleared woodland and see trees gradually return.

**Blocked by:** 26 Woodcutting

**Status:** resolved

**Milestone:** 3 · Hedgelands demo

- [x] Advance regrowth on elapsed world turns even when the tile is offscreen.
- [x] Respect occupied ground and preserve the last known appearance outside sight.
- [x] Test occupied and free tiles after equal elapsed time, including a reload.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

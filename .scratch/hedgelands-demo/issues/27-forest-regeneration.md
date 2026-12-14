# 27: Forest regeneration

**What to build:** Revisit cleared woodland and see trees gradually return.

**Blocked by:** 26 Woodcutting

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Advance regrowth on elapsed world turns even when the tile is offscreen.
- [ ] Respect occupied ground and preserve the last known appearance outside sight.
- [ ] Test occupied and free tiles after equal elapsed time, including a reload.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

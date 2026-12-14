# 51: Enemy spawning

**What to build:** Discover persistent zombies and wildlife while exploring.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Spawn actors on legal tiles, reflect occupancy in movement and show them only when visible.
- [ ] Preserve identity across turns and reloads. Keep the village spawn usable.
- [ ] Test occupied tiles and offscreen actors returning to view.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

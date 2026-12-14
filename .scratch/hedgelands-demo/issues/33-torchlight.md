# 33: Torchlight

**What to build:** Light or extinguish a torch to manage visibility at night.

**Blocked by:** 16 Day and night cycle, 24 Player inventory

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Show remaining duration. A torch supplies 30 lit turns and restores the seven-tile sight radius plus elevation.
- [ ] Preserve unused duration when extinguished. Revert to unlit sight on expiry.
- [ ] Test toggling, the final lit turn and a reload with partial duration.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

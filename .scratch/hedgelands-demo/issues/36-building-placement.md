# 36: Building placement

**What to build:** Build a simple structure on suitable adjacent land.

**Blocked by:** 26 Woodcutting, 28 Mining

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Highlight valid neighbors and show terrain, materials and access warnings. Reposition or cancel freely.
- [ ] Confirm once to consume materials, animate immediate completion and spend one turn. Respect one structure per tile and its walkability.
- [ ] Test invalid placement, a blocked approach, insufficient resources and cancellation after rotation.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

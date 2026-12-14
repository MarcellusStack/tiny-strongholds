# 35: Batch crafting

**What to build:** Choose a quantity and stop between completed items.

**Blocked by:** 34 Basic crafting

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Preview material and time costs and show remaining quantity during production.
- [ ] Each completed item consumes its inputs once. Stop safely on user request, exhausted materials or insufficient space.
- [ ] Compare an interrupted and reloaded batch with the same number of individual crafts.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

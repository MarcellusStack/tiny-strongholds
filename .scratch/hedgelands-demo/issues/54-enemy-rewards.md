# 54: Enemy rewards

**What to build:** Collect monster drops after winning an encounter.

**Blocked by:** 31 Ground loot, 53 Turn-based combat

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Award eligible gold to the counter and leave physical drops in a loot pile.
- [ ] Keep uncollected rewards through reloads and prevent repeated awards for the same defeat.
- [ ] Test a full backpack and a saved encounter immediately after victory.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 48: Walls and gates

**What to build:** Enclose a settlement while keeping routes usable.

**Blocked by:** 36 Building placement

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Build solid wall segments and gates with open and closed states. Warn when previewing a blocked approach.
- [ ] Opening a gate restores passage. Closed corners prevent diagonal shortcuts.
- [ ] Test opening and closing the only entrance, including a route that becomes blocked.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

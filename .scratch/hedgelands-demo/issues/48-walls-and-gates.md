# 48: Walls and gates

**What to build:** Enclose a settlement while keeping routes usable.

**Blocked by:** 36 Building placement

**Status:** resolved

**Milestone:** 4 · Hedgelands demo

- [x] Build solid wall segments and gates with open and closed states. Warn when previewing a blocked approach.
- [x] Opening a gate restores passage. Closed corners prevent diagonal shortcuts.
- [x] Test opening and closing the only entrance, including a route that becomes blocked.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

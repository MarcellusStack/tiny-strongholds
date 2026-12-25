# 31: Ground loot

**What to build:** Inspect a persistent pile, take individual items or take all that fits.

**Blocked by:** 24 Player inventory

**Status:** resolved

**Milestone:** 3 · Hedgelands demo

- [x] Merge drops on the same tile. Inspection is free and a successful collection costs one turn.
- [x] Leave overflow in place and remove the pile only when empty. Preserve it across reloads.
- [x] Test partial pickup, full inventory and repeated collection without duplication.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

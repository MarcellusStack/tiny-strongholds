# 24: Player inventory

**What to build:** Pack supplies in a 12-slot inventory and see gold separately.

**Blocked by:** 15 World turn simulation

**Status:** resolved

**Milestone:** 3 · Hedgelands demo

- [x] Start with food and basic supplies. Apply stack limits of 99 raw materials or seeds, 50 processed goods or herbs, 20 food and one equipment item.
- [x] Gold uses zero slots. Inspecting, splitting and moving stacks costs zero turns. Report overflow and retain the items.
- [x] Test full inventory, merging and partial transfers with conserved quantities.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

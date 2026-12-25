# 53: Turn-based combat

**What to build:** Choose whether to engage or retreat on the world map.

**Blocked by:** 32 Health and hunger, 52 Enemy behavior

**Status:** resolved

**Milestone:** 5 · Hedgelands demo

- [x] Show valid actions and visible health changes. Resolve an attack and the enemy phase for one turn.
- [x] Defeated actors stop acting. Preserve control after an encounter and expose player defeat for recovery.
- [x] Test victory, retreat, defeat and intervening encounters on two-tile moves.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

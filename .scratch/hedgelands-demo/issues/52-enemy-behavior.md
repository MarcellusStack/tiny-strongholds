# 52: Enemy behavior

**What to build:** Observe zombies investigating noise and creatures defending territory.

**Blocked by:** 14 Line of sight, 51 Enemy spawning

**Status:** resolved

**Milestone:** 5 · Hedgelands demo

- [x] Resolve local enemy decisions once per world turn. Use current sight, obstacles and recent noise.
- [x] Allow retreat from territorial creatures and stop pursuit when targets are lost according to behavior rules.
- [x] Test a blocked sightline, a noise and leaving a territory on a fixed map.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.
- [x] Reload after the action and verify the resulting world state and turn cost are preserved.

# 15: World turn simulation

**What to build:** Advance one shared clock through movement or waiting and inspect the current day and turn.

**Blocked by:** 11 Tile movement

**Status:** resolved

**Milestone:** 2 · Hedgelands demo

- [x] A committed action resolves its cost exactly once. Inspection, invalid actions and canceled input are free.
- [x] Use 40 daylight and 20 night turns. Resolve two-tile movement as one turn when available. Animation speed never changes time.
- [x] Compare action sequences at different display speeds and test both day boundaries.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

# 02: Load game assets

**What to build:** Enter the game through a loading screen that recovers from missing artwork.

**Blocked by:** 01 Initialize the game

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Show loading progress and render a representative terrain asset when ready.
- [ ] Identify failed assets and allow retry without creating another game. Use supplied, permitted artwork or a clearly identified temporary tile if art is pending.
- [ ] Test success and failed-load recovery from a production build served beneath a subdirectory.
- [ ] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

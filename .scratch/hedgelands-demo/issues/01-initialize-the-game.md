# 01: Initialize the game

**What to build:** Launch a playable Phaser 4 scene inside the maintainer-provided Vite React TypeScript app. Reuse the installed dependencies and scripts.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] A clean launch shows one canvas with an interactive target that visibly responds once per tap or click.
- [ ] React remounts clean up the previous game and listeners. An ordinary rerender preserves the scene.
- [ ] Run strict type checking, the production build and Vitest. Add a Playwright smoke check for launch and a single response after remount.
- [ ] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

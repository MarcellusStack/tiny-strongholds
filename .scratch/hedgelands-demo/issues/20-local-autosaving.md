# 20: Local autosaving

**What to build:** Reload the last completed turn after closing the browser.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] Use ordered versioned IndexedDB transactions for seed, random state, position, clock, discoveries and all active world changes.
- [ ] Keep the last successful save on failure and expose retry. Save each completed step of longer activities.
- [ ] Test interrupted writes, rapid successive turns and continuation against uninterrupted play.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.

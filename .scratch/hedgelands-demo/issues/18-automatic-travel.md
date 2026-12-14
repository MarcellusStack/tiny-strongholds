# 18: Automatic travel

**What to build:** Choose a discovered destination and follow a known route at one turn per second.

**Blocked by:** 12 Terrain movement advantages, 15 World turn simulation, 17 World map

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] Respect terrain shortcuts and resolved turn costs. Pause between turns on Stop, tap, click, Escape or app switching.
- [ ] Stop on a threat, encounter or blocked route. Consume the cancel gesture and report why travel ended.
- [ ] Test canceling mid-route, unreachable destinations and remaining stationary while backgrounded.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.

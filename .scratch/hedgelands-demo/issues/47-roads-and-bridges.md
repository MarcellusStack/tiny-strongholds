# 47: Roads and bridges

**What to build:** Connect sites with buildable roads and river crossings.

**Blocked by:** 12 Terrain movement advantages, 36 Building placement

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Place dirt roads, upgrade to paved roads and validate accessible banks before bridge placement.
- [ ] Allow two-tile road travel and movement across a completed bridge. Update routes when passage changes.
- [ ] Test broken road chains and a crossing that opens a previously unreachable destination.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

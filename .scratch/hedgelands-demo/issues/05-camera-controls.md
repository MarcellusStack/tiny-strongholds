# 05: Camera controls

**What to build:** Explore the grid by dragging, pinching, using zoom buttons and recentering.

**Blocked by:** 04 Responsive game viewport

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Keep the camera inside the world and preserve the map point under the zoom gesture where bounds allow.
- [x] Suppress selection after drags, pinch gestures and cancellations. Keep HUD text independent of zoom.
- [x] Test zoomed tile selection, edge panning and recentering after rotation.
- [x] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.

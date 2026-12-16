# 04: Responsive game viewport

**What to build:** Use the map in a desktop window and either phone orientation.

**Blocked by:** 03 Render isometric tiles

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Resize to the host and safe area. Reflow status and action panels without clipping or blocking controls.
- [x] Preserve selection on rotation and recalculate pointer coordinates. Target 44 CSS pixels per control.
- [x] Exercise 360×800, 390×844, their rotations and 1280×720. Verify selection and panel dismissal without click-through.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

Playwright verified selection, safe areas and panel dismissal after rotation in Chromium with desktop and emulated touch input. Physical Safari and Chrome checks remain part of release testing.

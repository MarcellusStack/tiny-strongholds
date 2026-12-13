# 04: Responsive game viewport

**What to build:** Use the map in a desktop window and either phone orientation.

**Blocked by:** 03 Render isometric tiles

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Resize to the host and safe area. Reflow status and action panels without clipping or blocking controls.
- [ ] Preserve selection on rotation and recalculate pointer coordinates. Target 44 CSS pixels per control.
- [ ] Exercise 360×800, 390×844, their rotations and 1280×720. Verify selection and panel dismissal without click-through.
- [ ] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

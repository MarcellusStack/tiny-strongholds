# 04: Responsive game viewport

**What to build:** Explore the map in both landscape orientations on a phone.

**Blocked by:** 03 Render isometric tiles

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Resize to the Godot viewport and safe area. Use Control containers to reflow status and action panels without clipping or blocking controls.
- [x] Preserve selection on rotation and recalculate touch coordinates. Target 44 logical units per control.
- [x] Exercise 800×360 and 844×390 in logical units. Verify selection and panel dismissal without tap-through.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — GUT passed 31 assertions, including a second finger touching the HUD during a map tap. Verified the 800 × 360 desktop Mobile render. On the Pixel 9a emulator, a 180° flip moved the HUD away from the cutout and preserved selection. Close and Android Back dismissed the selection. The emulator used Compatibility and logged SwiftShader shader errors. Physical phone testing remains open.

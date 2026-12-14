# 05: Camera controls

**What to build:** Control the Camera2D view by dragging, pinching, using zoom buttons and recentering.

**Blocked by:** 04 Responsive game viewport

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Keep the camera inside the world and preserve the map point under the zoom gesture where bounds allow.
- [x] Suppress selection after drags, pinch gestures and cancellations. Keep HUD text independent of zoom.
- [x] Test zoomed tile selection, edge panning and recentering after rotation.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — GUT passed 42 assertions including pinch anchoring and finger reuse across rotation. Verified the desktop Mobile render and tested zoom buttons, edge panning, recentering and zoomed selection across both landscape orientations on the Pixel 9a emulator (SwiftShader Compatibility). A scripted two-finger pinch zoomed without selecting a tile. Physical multitouch and phone GPU checks remain open.

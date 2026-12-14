# 05: Camera controls

**What to build:** Drag to pan the Camera2D view, pinch to zoom and double-tap the map to recenter without changing zoom or selection.

**Blocked by:** 04 Responsive game viewport

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Keep the camera inside the world and preserve the map point under the zoom gesture where bounds allow.
- [x] Suppress selection after drags, pinch gestures and cancellations. Keep HUD text independent of zoom.
- [x] Test zoomed tile selection, edge panning and recentering after rotation.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — Replaced the camera buttons with pinch zoom and double-tap recentering at the player's request. A second tap within 250 ms and 24 logical units preserves selection and zoom. Verified 49 GUT assertions, the desktop Mobile render and the gesture sequence across both landscape orientations on the Pixel 9a emulator. Installed the updated APK on the S26 Ultra. Physical touch and performance checks remain open.

2026-12-14 — GUT passed 42 assertions including pinch anchoring and finger reuse across rotation. Verified the desktop Mobile render and tested zoom buttons, edge panning, recentering and zoomed selection across both landscape orientations on the Pixel 9a emulator (SwiftShader Compatibility). A scripted two-finger pinch zoomed without selecting a tile. Physical multitouch and phone GPU checks remain open.

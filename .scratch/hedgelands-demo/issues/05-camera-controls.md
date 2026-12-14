# 05: Camera controls

**What to build:** Control the Camera2D view by dragging, pinching, using zoom buttons and recentering.

**Blocked by:** 04 Responsive game viewport

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Keep the camera inside the world and preserve the map point under the zoom gesture where bounds allow.
- [ ] Suppress selection after drags, pinch gestures and cancellations. Keep HUD text independent of zoom.
- [ ] Test zoomed tile selection, edge panning and recentering after rotation.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

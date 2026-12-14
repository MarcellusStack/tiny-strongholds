# 33: Torchlight

**What to build:** Light or extinguish a torch to manage visibility at night.

**Blocked by:** 16 Day and night cycle, 24 Player inventory

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Use PointLight2D for torchlight and keep hidden tiles concealed by fog of war. Show remaining duration. A torch supplies 30 lit turns and restores the seven-tile sight radius plus elevation.
- [ ] Preserve unused duration when extinguished. Revert to unlit sight on expiry.
- [ ] Test toggling, the final lit turn and a reload with partial duration.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

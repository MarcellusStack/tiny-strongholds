# 51: Enemy spawning

**What to build:** Discover persistent zombies and wildlife while exploring.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Spawn actors on legal tiles, reflect occupancy in movement and show them only when visible.
- [ ] Preserve identity across turns and reloads. Keep the village spawn usable.
- [ ] Test occupied tiles and offscreen actors returning to view.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 52: Enemy behavior

**What to build:** Observe zombies investigating noise and creatures defending territory.

**Blocked by:** 14 Line of sight, 51 Enemy spawning

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Resolve local enemy decisions once per world turn. Use current sight, obstacles and recent noise.
- [ ] Allow retreat from territorial creatures and stop pursuit when targets are lost according to behavior rules.
- [ ] Test a blocked sightline, a noise and leaving a territory on a fixed map.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

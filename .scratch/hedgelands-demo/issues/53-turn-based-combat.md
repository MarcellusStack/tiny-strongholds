# 53: Turn-based combat

**What to build:** Choose whether to engage or retreat on the world map.

**Blocked by:** 32 Health and hunger, 52 Enemy behavior

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Show valid actions and visible health changes. Resolve an attack and the enemy phase for one turn.
- [ ] Defeated actors stop acting. Preserve control after an encounter and expose player defeat for recovery.
- [ ] Test victory, retreat, defeat and intervening encounters on two-tile moves.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 50: Building adjacency

**What to build:** Choose building locations using visible proximity bonuses.

**Blocked by:** 42 Farming, 43 Processing buildings, 44 Cooking and milling

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Show faster riverside growth, increased farm yield near windmills, local sawmill benefits and decoration effects on housing.
- [ ] Update affected buildings when a relevant neighbor changes. Make the active benefit visible before and after placement.
- [ ] Compare otherwise identical sites and verify removing a neighbor ends its benefit.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

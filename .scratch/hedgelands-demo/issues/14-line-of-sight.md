# 14: Line of sight

**What to build:** Use elevated terrain to see farther while cover conceals distant tiles.

**Blocked by:** 13 Fog of war

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Daylight sight reaches seven tiles. Elevation adds four. Mountains, dense forest and buildings obstruct sight.
- [ ] Recompute visible tiles on movement and retain previously discovered ground behind obstacles.
- [ ] Test open ground, a ridge, an obstruction and the first tile beyond the sight limit.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

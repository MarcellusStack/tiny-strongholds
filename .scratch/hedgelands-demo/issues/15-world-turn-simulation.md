# 15: World turn simulation

**What to build:** Advance one shared clock through movement or waiting and inspect the current day and turn.

**Blocked by:** 11 Tile movement

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] A committed action resolves its cost exactly once. Inspection, invalid actions and canceled input are free.
- [ ] Use 40 daylight and 20 night turns. Resolve two-tile movement as one turn when available. Animation speed never changes time.
- [ ] Compare action sequences at different display speeds and test both day boundaries.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

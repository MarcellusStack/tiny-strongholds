# 67: Inhabitant professions

**What to build:** Assign a farmer, woodcutter or guard and see the work performed.

**Blocked by:** 40 Storage buildings, 42 Farming, 53 Turn-based combat, 66 Inhabitant simulation

**Status:** ready-for-agent

**Milestone:** 7 · Hedgelands demo

- [ ] Designate work areas remotely. Farmers plant and harvest, woodcutters gather within bounds and guards patrol at night.
- [ ] Workers deliver goods to accessible storage, retain progress on reassignment and earn perk choices through practice.
- [ ] Test all three jobs, full storage and changing assignments mid-schedule.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

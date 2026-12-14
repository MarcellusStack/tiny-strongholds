# 24: Player inventory

**What to build:** Pack supplies in a 12-slot inventory and see gold separately.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Start with food and basic supplies. Apply stack limits of 99 raw materials or seeds, 50 processed goods or herbs, 20 food and one equipment item.
- [ ] Gold uses zero slots. Inspecting, splitting and moving stacks costs zero turns. Report overflow and retain the items.
- [ ] Test full inventory, merging and partial transfers with conserved quantities.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 31: Ground loot

**What to build:** Inspect a persistent pile, take individual items or take all that fits.

**Blocked by:** 24 Player inventory

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Merge drops on the same tile. Inspection is free and a successful collection costs one turn.
- [ ] Leave overflow in place and remove the pile only when empty. Preserve it across reloads.
- [ ] Test partial pickup, full inventory and repeated collection without duplication.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

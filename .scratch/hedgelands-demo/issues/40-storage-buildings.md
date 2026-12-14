# 40: Storage buildings

**What to build:** Deposit and withdraw stacks and build using nearby supplies.

**Blocked by:** 37 Building interactions

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Support a chest, storehouse and warehouse with 20, 50 and 100 slots respectively.
- [ ] Construction draws from storage within five tiles of the site. Preview combined availability and deduct exactly once.
- [ ] Test the five-tile boundary, partial stacks and cancellation without resource loss.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

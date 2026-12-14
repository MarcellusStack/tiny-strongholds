# 20: Local autosaving

**What to build:** Reload the last completed turn after closing the app.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] Use Godot FileAccess under user:// for versioned per-world saves. Validate a temporary snapshot before replacing the active save. Store the turn number, seed, random state, position, clock, discoveries and all active world changes together.
- [ ] Keep the last successful save on failure and expose retry. Save each completed step of longer activities.
- [ ] Test interrupted writes, rapid successive turns and continuation against uninterrupted play.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

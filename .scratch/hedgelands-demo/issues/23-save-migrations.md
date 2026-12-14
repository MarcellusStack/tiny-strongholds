# 23: Save migrations

**What to build:** Open an older world after a new region becomes available.

**Blocked by:** 20 Local autosaving

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] Use a versioned fixture to attach a region while retaining existing geography, buildings, progress and discoveries.
- [ ] Repeated loading adds the region once. Failure preserves the original and offers recovery.
- [ ] Test a migrated fixture, repeat loading, interrupted migration and a newer unsupported version.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

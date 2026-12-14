# 06: Seeded world generation

**What to build:** Enter or reuse a seed to explore a reproducible 256 × 256 Hedgelands grid.

**Blocked by:** 03 Render isometric tiles

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Show the seed and allow a fresh start with the same or a new seed.
- [ ] Generate 65,536 addressable tiles. Draw terrain in tile layers and keep simulation data independent of scene nodes. Check panning on a populated region.
- [ ] Compare sampled locations across reloads, changed seeds and different exploration orders.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

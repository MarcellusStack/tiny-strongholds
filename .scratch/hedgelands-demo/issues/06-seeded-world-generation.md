# 06: Seeded world generation

**What to build:** Enter or reuse a seed to explore a reproducible 256 × 256 Hedgelands grid.

**Blocked by:** 03 Render isometric tiles

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Show the seed and allow a fresh start with the same or a new seed.
- [x] Generate 65,536 addressable tiles. Draw terrain in tile layers and keep simulation data independent of scene nodes. Check panning on a populated region.
- [x] Compare sampled locations across reloads, changed seeds and different exploration orders.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — Generated 500 distinct worlds from seeds 0–499 with no rejected maps. Two independent Godot processes produced the same combined digest. GUT passed 12 tests with 320 assertions. Desktop Mobile rendered the village and pines. The camera keeps a margin of tiles loaded for tall artwork and panning.

2026-12-14 — Tested seed entry, replay, randomization, panning and tile inspection across both landscape orientations on the Pixel 9a emulator (SwiftShader Compatibility). Replayed Briar after reinstalling the APK and confirmed the village surroundings matched. The emulator used hardware-key input. Software keyboard overlap and physical phone GPU performance remain unverified.

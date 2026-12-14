# 02: Load game assets

**What to build:** Enter the game through a loading screen that recovers from missing artwork.

**Blocked by:** 01 Initialize the game

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Show loading progress and render a representative terrain asset when ready.
- [x] Identify failed assets and allow retry without creating another game. Use supplied, permitted artwork or a clearly identified temporary tile if art is pending.
- [x] Test success and failed-load recovery from an offline Android export with Godot-imported textures.
- [x] Verify the journey on Android in portrait and landscape. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — GUT passed 16 assertions. The offline Pixel 9a emulator displayed the imported terrain and village in both orientations. A separate debug export requested missing.png once. Retry recovered in place and the first tap counted once in both orientations. Rotation preserved the count. Desktop used Forward Mobile. The emulator used Compatibility and logged SwiftShader shader errors. Physical Android testing remains open.

# 03: Render isometric tiles

**What to build:** Inspect a patch of terrain on a continuous isometric grid drawn with an isometric TileSet and separate TileMapLayer nodes for terrain and scenery.

**Blocked by:** 02 Load game assets

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] Adjacent diamonds align, scenery overlaps in depth order and one location corresponds to one tile.
- [x] Selecting a tile highlights its coordinates. Outside taps leave selection alone.
- [x] Test center, edge and corner selection using a known grid.
- [x] Verify the journey on Android in portrait and landscape. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-14 — All 18 GUT assertions passed, including pinch cancellation and rotation at 360 × 800 and 390 × 844. Checked adjacent diamonds and scenery on desktop Forward Mobile. The Pixel 9a emulator preserved the corner selection after an outside tap and rotation, then selected an edge tile in landscape. Android used the Compatibility fallback. Physical phone testing remains open.

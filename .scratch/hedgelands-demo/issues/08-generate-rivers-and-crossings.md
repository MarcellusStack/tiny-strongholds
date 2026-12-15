# 08: Generate rivers and crossings

**What to build:** Find rivers with usable bridge crossings.

**Blocked by:** 07 Generate terrain

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [x] Rivers follow continuous courses. Bridges connect accessible banks and ordinary water blocks walking.
- [x] Keep crossing positions stable for a seed and leave viable routes across the starting area.
- [x] Verify connectivity over bridges and blocked travel through open water on multiple seeds.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-15 — All 15 GUT tests passed. Checked river continuity and routes on Aldren, Briar, 0, Oak and Delta. On the Pixel 9a emulator in both landscape orientations, Aldren showed a walkable bridge at (139, 128) and impassable water at (139, 127). Selection survived rotation. The emulator fell back to GLES3 and logged shader link errors. The crossing rendered correctly there and on desktop with D3D12 Mobile. Physical phone performance remains unverified.

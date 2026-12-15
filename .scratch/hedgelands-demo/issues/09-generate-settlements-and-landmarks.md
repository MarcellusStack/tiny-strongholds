# 09: Generate settlements and landmarks

**What to build:** Scout the trading village, riverside and foothill sites, ruins and discoveries.

**Blocked by:** 08 Generate rivers and crossings

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [x] Guarantee viable routes between the village, both sites and the hunt area. Each site has nearby woods and reachable surface ore.
- [x] Reserve distinct terrain advantages and distribute discoveries with a playtest target of 15–25 tiles between points of interest.
- [x] Check reproducibility and reachability across a seed sample, including maps split by rivers.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

2026-12-15 — All 17 GUT tests passed. Checked replay, site resources, landmark spacing and bridge-dependent routes on Aldren, Briar, 0, Oak and Delta. On the Pixel 9a emulator, scouted Aldren’s riverside (142, 110), ore (146, 110), ruins (110, 128), foothills (55, 128) and hunt (223, 128). Selection survived landscape rotation. The emulator used GLES3 and logged shader link errors. D3D12 Mobile passed on Windows. Physical phone performance remains unverified.

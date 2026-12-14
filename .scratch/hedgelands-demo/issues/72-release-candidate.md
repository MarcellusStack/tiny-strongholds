# 72: Release candidate

**What to build:** Export an installable Android release APK from Godot and verify the full adventure.

**Blocked by:** 01 Initialize the game, 02 Load game assets, 03 Render isometric tiles, 04 Responsive game viewport, 05 Camera controls, 06 Seeded world generation, 07 Generate terrain, 08 Generate rivers and crossings, 09 Generate settlements and landmarks, 10 Introduce the player, 11 Tile movement, 12 Terrain movement advantages, 13 Fog of war, 14 Line of sight, 15 World turn simulation, 16 Day and night cycle, 17 World map, 18 Automatic travel, 19 Fast travel, 20 Local autosaving, 21 World selection, 22 Save management, 23 Save migrations, 24 Player inventory, 25 Gathering tools, 26 Woodcutting, 27 Forest regeneration, 28 Mining, 29 Fishing and foraging, 30 Manual harvesting, 31 Ground loot, 32 Health and hunger, 33 Torchlight, 34 Basic crafting, 35 Batch crafting, 36 Building placement, 37 Building interactions, 38 Found a stronghold, 39 Multiple strongholds, 40 Storage buildings, 41 Beds and resting, 42 Farming, 43 Processing buildings, 44 Cooking and milling, 45 Building upgrades, 46 Dismantling, 47 Roads and bridges, 48 Walls and gates, 49 Watchtowers, 50 Building adjacency, 51 Enemy spawning, 52 Enemy behavior, 53 Turn-based combat, 54 Enemy rewards, 55 Nighttime threats, 56 Settlement attacks, 57 Repairs and ruins, 58 Death and recovery, 59 Character creation, 60 Experience and attributes, 61 Individual skills, 62 Perks and mastery, 63 Equipment, 64 Village merchants, 65 Housing and recruitment, 66 Inhabitant simulation, 67 Inhabitant professions, 68 Automated production, 69 Quests and boss dossier, 70 First boss hunt, 71 Game audio

**Status:** ready-for-agent

**Milestone:** 9 · Hedgelands demo

- [ ] Confirm the Android release uses the Mobile renderer and record the actual rendering driver on the test device. Exercise bundled assets offline in installed release builds on a physical Android phone. Record performance and balance findings and resolve release blockers.
- [ ] Run the complete village-to-hunt journey, including rotation, travel interruption, storage, overnight damage, advancement, trade and return after victory.
- [ ] Run headless GUT tests and on-device journeys. Verify failed-save recovery, migration and cross-device transfer. Record build versions, devices and release results.

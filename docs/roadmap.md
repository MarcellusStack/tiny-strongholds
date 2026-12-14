# Tiny Strongholds · Playable milestones

Each milestone builds on the last. Run its acceptance check on Android with touch in both landscape orientations. Recheck earlier journeys as systems interact. The [tech stack](tech-stack.md#verification) defines the Godot and Android checks.

| Milestone | Playable result | Acceptance check |
| --- | --- | --- |
| 1 · Explore | Godot project, seeded 256 × 256 Hedgelands, isometric camera, eight-way movement, and fog of war | Start at the village, pan and zoom, then use a woodland shortcut. Rotate the phone and select the intended tile again. |
| 2 · Pass time and save | Shared clock, daylight, torchlight, travel, and independent local saves | Stop automatic travel by touch, cross dusk, reload, and verify position, clock, and explored ground. |
| 3 · Gather and survive | Gathering tools, quick and manual harvesting, hunger, inventory, and crafting | Gather food, eat, and interrupt a crafting batch. Confirm completed items and elapsed turns agree after reload. |
| 4 · Found a stronghold | Construction, storage, fields, farming, beds, and upgrades | Compare the two founding sites, name a keep, plant a field, sleep until dawn, and verify growth. Cancel a placement without spending a turn. |
| 5 · Survive encounters | Enemy turns, combat, structure damage, death, and recovery | Survive a night encounter, then test defeat. Recover dropped resources and verify the gold balance survived. |
| 6 · Develop a character | Character creation, attributes, skill practice, perk choices, and equipment | Earn a rank through practice, spend a point, equip a backpack, and verify the changes after reloading. |
| 7 · Run a settlement | Merchants, one recruitable inhabitant, work areas, and staffed production | Trade at the village, house a recruit, assign work, and verify delivery to storage. Switch jobs and check retained progress. |
| 8 · Complete the hunt | Quests, dossier, seeded clues, boss encounter, and persistent regional reward | Follow a clue, use the dossier to find the boss, finish the hunt, and continue playing in the changed Hedgelands after reload. |
| 9 · Release the demo | Audio, balancing, performance tuning, and Godot Android exports | Complete the core loop in installed builds on Android devices. Verify touch controls, resizing, interruption recovery, and save transfer. |

## Release boundary

The [demo](blueprint.md#demo-scope) covers one region, one playable people and specialty, one trading village, one recruitable inhabitant, and one boss hunt. Test future region additions with a save fixture. Further regions, companions and seasons follow the mobile demo.

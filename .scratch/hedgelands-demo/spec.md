# Tiny Strongholds · The Hedgelands mobile demo

Status: ready-for-agent

## Problem Statement

Players want to explore at their own pace, build a home worth returning to, and see their choices change a persistent world. A decision to clear woodland, spend the last daylight gathering food, or follow a clue after dark should matter on the next expedition. A phone player needs the same control over those decisions as someone playing at a desk, including after a short interruption.

## Solution

Start as an Aldren Waldläufer at a trading village just after sunrise. Explore one seeded isometric region, found a stronghold, recruit an inhabitant, and prepare for an optional boss hunt. Movement, work, and encounters share one map and clock. The player controls when time passes and can return to the same world after the hunt or after closing the app.

## User Stories

### Explore and travel

1. As a new player, I want to name and customize my Aldren Waldläufer, so that my adventurer feels like my own.
2. As an explorer, I want to enter and share a world seed, so that friends can start with the same geography.
3. As a newcomer, I want food, tools, and a village nearby at sunrise, so that I can choose my first expedition.
4. As a scout, I want to compare a fertile riverside with defensible foothills, so that my first keep reflects my priorities.
5. As an explorer, I want to find ruins, deposits, shrines, and encounters between destinations, so that detours can pay off.
6. As a traveler, I want reachable destinations highlighted in eight directions, so that I can see what one turn buys.
7. As a Waldläufer, I want two-tile woodland shortcuts with encounters checked along the way, so that my specialty saves daylight without skipping danger.
8. As an explorer, I want to distinguish unknown land, remembered terrain, and live sightings, so that I can plan around uncertainty.
9. As a scout, I want elevation, cover, torchlight, and darkness to affect sight, so that terrain and equipment matter.
10. As a traveler, I want a zoomable map with custom markers, so that I can revisit discoveries.
11. As a traveler, I want paced or accelerated travel on known routes, so that I can revisit distant sites efficiently.
12. As a traveler, I want to stop a journey myself and halt automatically at danger or a blockage, so that I can reconsider my route.

### Play across devices and sessions

13. As a phone player, I want to pan, zoom, and recenter without moving, so that looking around costs no turns.
14. As a phone player, I want every action accessible by touch in either landscape orientation, so that I can finish the demo without peripherals.
15. As a player, I want free inspection and clear action costs, so that I can think before ending a turn.
16. As a returning player, I want independent worlds, automatic saves, and manual saves, so that I can resume the right adventure.
17. As a player changing devices, I want to export and import a world, so that I can carry my progress with me.
18. As an interrupted player, I want to return at a completed turn boundary, so that time and items are accounted for exactly once.
19. As a long-term player, I want region updates to preserve my settled land, so that I can keep playing an established world.

### Gather and survive

20. As a gatherer, I want my tool belt to select an appropriate reusable tool, so that gathering takes little inventory management.
21. As a gatherer, I want to choose a reliable quick harvest or a short manual challenge, so that I can trade attention for extra yield.
22. As a forester, I want cleared tiles to support construction or regrowth, so that harvesting changes my future routes.
23. As a prospector, I want ore to run out and fishing spots to replenish, so that I can plan return trips.
24. As a traveler, I want stackable supplies, a backpack, and visible slot limits, so that I can pack for a trip.
25. As a collector, I want persistent loot piles with individual pickup and Take All, so that I can recover excess goods later.
26. As a hungry adventurer, I want to compare food effects and recovery options, so that I can plan for a long journey.
27. As a night traveler, I want to switch a torch off and on, so that I can conserve light.
28. As a crafter, I want to see known recipes and unlock requirements and discover hidden recipes, so that I have clear goals and surprises.
29. As a solo player, I want to run production buildings and interrupt crafting batches, so that I can make progress before recruiting anyone.

### Build and manage

30. As a founder, I want to name a keep on suitable land and establish additional strongholds, so that I can settle beyond the suggested sites.
31. As a builder, I want to preview adjacent placements, costs, and access warnings, so that I can revise a plan for free.
32. As a builder, I want to use nearby storage and complete a structure in one turn, so that building stays quick while the world advances.
33. As a traveler, I want to place a wilderness bed and rest safely for a chosen duration, so that I can travel far from home.
34. As a sleeper, I want a summary of events while I slept, so that I know what changed overnight.
35. As a farmer, I want visible crop stages and enough seeds to replant, so that I can sustain a food supply.
36. As a settler, I want nearby rivers and production buildings to affect yields, so that layout matters.
37. As a builder, I want roads, bridges, walls, gates, and watchtowers, so that I can shape movement, protection, and sight.
38. As a ruler, I want to upgrade buildings in place and extend influence, so that I can support more housing and services.
39. As a builder, I want to repair damage, dismantle buildings, salvage ruins, or rebuild, so that I can recover and adapt.
40. As a trader, I want local prices, limited inventories, and restocking, so that I can plan when to sell and buy.
41. As a ruler, I want to recruit and house a named inhabitant with a trait and proficiency, so that the settlement feels inhabited.
42. As a ruler, I want to assign farming, woodcutting, or guard duty remotely and designate work areas, so that I control how my land is used.
43. As a ruler, I want workers to follow paths and schedules, deposit goods, and retain skills between jobs, so that work has visible consequences.
44. As a producer, I want staffed recipes to consume stored inputs, so that settlement work can continue while I explore.
45. As a ruler, I want to understand happiness, food, housing, and danger, so that I can prevent departures and replace lost inhabitants.

### Develop and hunt

46. As an adventurer, I want experience from discoveries, quests, and fights, so that several play styles lead to advancement.
47. As a learner, I want practice and skill points to advance the same ranks, so that spending a point preserves practice progress.
48. As a specialist, I want milestone perk choices and the option to buy alternatives or redistribute choices, so that I can adapt my character.
49. As a master woodcutter, I want to preview Mass Felling and collect excess wood later, so that I can clear land deliberately.
50. As an adventurer, I want readable equipment rarity, slots, and bonuses, so that I can compare gear in grayscale.
51. As an explorer, I want enemies to respond to noise, sight, and territory, so that I can choose when to engage or retreat.
52. As a defender, I want exposed structures to face nighttime threats, so that my settlement layout matters even when I am away.
53. As a defeated player, I want to wake at my home bed or village and retrieve dropped resources, so that setbacks preserve my gold and progression.
54. As a hunter, I want village rumors and seeded clues recorded in a dossier, so that I can infer the boss's route and weaknesses.
55. As a hunter, I want a full turn of warning before a heavy attack, so that I have a chance to respond.
56. As a settler, I want the hunt to grant a persistent regional reward while ordinary expansion remains available independently, so that I can choose my goals.
57. As a player, I want feedback through animation, sound, text, and recognizable shapes, so that I can understand outcomes on a small screen or with sound muted.

## Implementation Decisions

- Use Godot 4.8 stable with the Mobile renderer for Android. Use typed GDScript for simulation, isometric TileMapLayer nodes for terrain, Camera2D for navigation, Control nodes for the HUD and menus, and Godot audio buses for sound. Use the Tiny Tiles grayscale direction and a continuous isometric map. Keep responsive HUD layout independent of camera zoom.
- A new world accepts a seed. Generate a reproducible 256 × 256 Hedgelands for that release. Guarantee routes to the village, both sites, nearby woods, surface ore, and the hunt. Aim for discoveries every 15–25 tiles. Support opening additional regions in later releases.
- Resolve validated player actions through the same simulation for manual play, automatic travel, sleep, and batches. Return observable changes and elapsed turns to presentation. Free or rejected actions cost zero. A 60-turn day has 40 daylight and 20 night turns. Offscreen activity follows that clock.
- Prevent diagonal corner cutting. Roads and consecutive eligible woodland or brush allow up to two tiles in a turn. Stop on intermediate encounters. Mountains block movement and rivers require bridges. Start sight at seven tiles by daylight or torch and four in darkness, plus four on elevation. Respect obstructions. Buildings and towers provide local sight.
- Normal travel advances one turn per second. Warn before accelerated travel. Both honor cancellation and danger stops. A stop gesture, panel dismissal, drag, pinch, double-tap, rotation, or app switch must never issue a stray action. Pinch to zoom and double-tap to recenter. Keep Stop visible during travel. Keep critical controls inside safe areas, with 44 × 44 logical unit targets as the starting point.
- Use versioned per-world files under Godot’s user data directory. Write and validate a temporary snapshot before promoting it and keep the previous valid save for recovery. Persist seed, generation version, random state, clock, entities, terrain changes, discoveries, progression, gold, inventory, and interrupted activity. Retain the last good save on failure and offer retry. Validate imports before replacement. Preserve older worlds when adding regions.
- Apply the approved resource tables for stacks, food, and recipes. Start with 12 player slots and 20/50/100 storage slots. Tools use a belt. Gold uses its own counter and survives death. Each harvest, pickup, meal, or crafted item costs one turn. A full hunger meter lasts 200 turns. A torch lasts 30 lit turns. Allow basic healing mixtures.
- Make the five production chains usable by hand, including milling grain before baking bread. Support staffed inputs from nearby storage. Grow vegetables, grain, and flax over 60, 120, and 180 base turns. Maintain four visible stages, seed returns, regrowth, and depletion.
- Build on one adjacent tile using inventory and storage within five tiles of the site. Check access, terrain, rank, recipes, and costs. Confirmation, upgrade, repair, and dismantling each take one turn. Keep spacing starts at 50 tiles with fixed founding costs. Influence radii of 8/16/24 correspond to population caps of 5/15/40, subject to housing and food. The demo has one recruitable inhabitant at a time.
- Allow five-turn rest, ten-turn rest, or sleep until dawn when safe to start. Advance all intervening turns without waking the player. Preserve structure damage. Home beds belong to strongholds. On death, return next morning to the selected home bed or the village if the bed or keep is gone.
- Apply the character and building blueprints for rank bonuses, inhabitants, and upgrades. Start with a level cap of 100, two attribute points and one skill point per level. Three ranks take 10/30/60 additional successful actions before tuning. Offer two perks at each of Skilled and Master. The other choice costs two points. Preserve earned ranks during paid redistribution.
- Resolve enemy turns locally on the shared map. Use one authored hunt with variable clue locations, a readable route, advance warning, and a lasting reward. Continue the same world after victory.

## Testing Decisions

- Exercise the installed app as a player on Android. Start a known world, explore, gather, build, sleep, trade, follow a clue, finish the hunt, and reload. Assert visible outcomes and playable controls. Use the same journeys with touch in both landscape orientations.
- Use headless GUT tests at the public game action and save/load boundary for repeatable scenarios involving generation, movement, turns, inventory, crafting, farming, settlement work, combat, and migration. Compare resulting worlds or player-visible outcomes. Avoid assertions on private helpers, draw calls, or scene structure.
- Exercise interruption after a partial batch, an encounter on the first step of a shortcut, full inventory, an unavailable home bed, and failed save or import. Compare resumed outcomes with uninterrupted play. Load an older world with a fixture adding a region.
- Check layout at 800 × 360 and 844 × 390 logical units. Verify Godot Android exports on Android devices before release, including text entry, audio, app switching, performance, and file transfer.
- The first ticket establishes a runnable Godot project and an Android export preset. The accepted roadmap journeys provide the initial examples. Add the first runnable checks alongside the first playable slice.

## Out of Scope

Additional playable peoples and regions, selectable world sizes, companions, armies, rival settlements, village raids, inter-settlement trade routes, seasons, food spoilage, gear durability, advanced alchemy, fatigue, cold, poison, dedicated research and multi-building plans are future work.

## Further Notes

The nine milestones define playable checkpoints. Treat numeric balancing values as playtest defaults. Use the approved character, biome, building, and resource tables for detailed content. Match provisional upgrade names to available art. Prepare Android APKs for device testing. Store publication is a separate release decision.

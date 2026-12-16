# Tiny Strongholds · Buildings

A bed lets a traveler sleep far from home. Placing a keep founds a named stronghold. Both use the same placement rules.

## Stronghold influence

Players can build on suitable land inside or outside a stronghold. Buildings within the keep's influence belong to that stronghold and participate in settlement management. Upgrading the keep expands its influence.

| Keep | Influence radius | Population cap |
| --- | ---: | ---: |
| Wooden Keep | 8 tiles | 5 |
| Stone Keep | 16 tiles | 15 |
| Castle | 24 tiles | 40 |

Use these values for playtesting. Housing and food also limit population. Start with a minimum distance of 50 tiles between keeps so two castles have room to grow. Every new keep costs the same materials, regardless of how many strongholds the player owns.

## Placement

1. Select a building. Highlight suitable tiles among the player's eight neighbors. Each structure occupies one tile.
2. Check terrain, materials, and any required Construction rank, keep level, recipe, or boss reward. Check spacing when placing a keep.
3. Preview and reposition freely. Warn if placement would cut off access to a house, field, storage building, or workplace.
4. On confirmation, draw materials from inventory and automatically use storage within five tiles of the **building site**. Complete the structure immediately with a short animation and advance the world one turn.

Tap or click an owned building from anywhere to inspect its stats and available actions. Assign inhabitants remotely. Move close to craft, collect supplies, or sleep.

Later, let players lay out several previews as a construction plan and complete individual structures as materials become available.

### Terrain requirements

| Building | Required site |
| --- | --- |
| Keep | Cleared, stable ground |
| House | Cleared, buildable ground |
| Field | Fertile soil |
| Bridge | Water between accessible banks |
| Mine | Ore-bearing ground |
| Fishing hut | Adjacent to water |
| Watermill | Adjacent to a river |

## Access and movement

Characters can stand on roads, bridges, fields, beds, and open gates. Houses, keeps, walls, and closed gates block passage. Inhabitants need a walkable route to each destination. For a solid building, preserve a reachable approach tile. Apply the usual diagonal corner restrictions.

For example, a wall across the only approach to a warehouse can strand a worker carrying timber. Warn the player during placement so they can leave a gap or add a gate.

## Building categories

These categories cover the wider game. See the [demo scope](blueprint.md#demo-scope) for the first playable release.

| Category | Examples | Purpose |
| --- | --- | --- |
| Settlement | Keep, house, town hall | Found settlements and house inhabitants |
| Storage | Chest, warehouse, granary | Store supplies and support nearby construction |
| Production | Field, farm, windmill, watermill, sawmill, mine, fishing hut | Grow crops, gather resources, and process goods |
| Crafting | Workshop, smithy, furnace, loom, kitchen | Make goods, gear, and meals |
| Defense | Wall, gate, watchtower | Control access and extend visibility |
| Infrastructure | Road, bridge, well | Connect sites, cross rivers, and provide water |
| Wilderness | Bed, campfire, tent | Support expeditions away from home |
| Commerce | Market, trading post | Support trade |
| Decoration | Tree, statue, fountain | Personalize a settlement |

## Upgrades

An upgrade costs one turn and improves stats or unlocks an ability on the same tile. Buildings can have up to three levels. Simple structures such as beds and bridges can stay at one level. Match level names and visual changes to the available artwork. The names below are provisional.

| Structure | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| Keep | Wooden Keep | Stone Keep | Castle |
| Housing | Hut | Cottage | Manor |
| Storage | Chest | Storehouse | Warehouse |
| Farming | Field | Farm | Irrigated Farm |
| Wall | Palisade | Stone Wall | Fortified Wall |
| Gate | Wooden Gate | Reinforced Gate | Gatehouse |
| Tower | Lookout | Watchtower | Guard Tower |
| Crafting | Workbench | Workshop | Master Workshop |
| Cooking | Campfire | Hearth | Kitchen |
| Road | Dirt Road | Paved Road | — |

A hut houses one inhabitant, a cottage houses three, and a manor houses five. Players can build roads between settlements and upgrade them to paved roads. The current road movement allowance is two tiles per turn.

## Recipes and production

Basic building recipes are available from the start. Unlock advanced buildings and upgrades through Construction ranks, merchants, quests, discoveries, and boss rewards. A dedicated research system is deferred beyond the demo.

Players can operate every production building. To automate it, assign a worker and choose a production recipe. While the worker is on duty, the building automatically draws the required inputs from nearby storage. See [production chains](resources.md#production-chains) for inputs and outputs.

Placement can improve production and living conditions. Fields near rivers grow faster. Farms near windmills yield more crops. Sawmills improve nearby timber processing. Decorations near houses increase residents' happiness.

## Damage, removal, and ruins

Spend materials and one turn to repair a damaged building. Dismantling a standing structure costs one turn and returns part of its materials.

At zero health, a building leaves ruins occupying its tile. Clear the ruins to salvage materials and free the tile, or rebuild the former structure there at a reduced material cost.

See [Biomes](biomes.md) for founding terrain and [Characters](characters.md) for skill progression.

# Tiny Strongholds

*Working title*

A turn-based medieval stronghold RPG with roguelike-inspired exploration in a persistent procedural world. Scout a region, pick where to settle, and turn a small keep into a base for trade, farming, and monster hunts. The demo is open-ended. Defeating a boss changes the region and leaves you free to keep playing.

The browser demo supports desktop and phone play from the first milestone. All actions work with touch in both landscape orientations. See [responsive layout and controls](tech-stack.md#responsive-layout-and-controls).

## Core loop

Start alone as an adventurer. Over time, grow into a ruler and recruit inhabitants who can take over routine work. Exploration, construction, and combat share one continuous tile map.

- **Explore and settle.** Fog of war hides unexplored land. Select nearby tiles to travel and reveal your surroundings. The seeded Hedgelands offer two promising founding sites. The riverside favors farming and trade. The foothills are easier to defend but have less room to expand. You can also find your own site.
- **Build and prepare.** Farm for provisions, trade for supplies, craft gear, and expand within the terrain around your keep. Start with a bed, a field, and one meaningful expansion per founding site.
- **Track and fight.** Follow rumors, tracks, and encounter clues in a boss dossier. Clues reveal routes, habits, or weaknesses so you can choose where to intercept a boss and what to bring. Start with one authored hunt whose clue locations vary by world seed.
- **Develop your character.** Earn experience through new discoveries, quests, and fights. Spend points on attributes and skills, practice individual skills, and choose perks as you advance. Carry gear and supplies in a small inventory.
- **Decide when to sleep.** Zombies make travel riskier after dark, and some clues are easier to find at night. Carry supplies to build a bed far from home.
- **Recover after death.** Choose a home bed in a stronghold. After death, wake there the following morning. Fall back to the starting village if you have no home bed or lose that bed or its keep. Sleeping in the wilderness leaves your home bed set. Keep your gold, progression, and surviving structures. Recover dropped resources where you died and rebuild as needed.

## Movement and visibility

Highlight every destination reachable in one turn using current terrain, specialties, and stat upgrades. Tap or click a highlighted tile to move. Allow all eight directions and prevent diagonal movement through blocked corners. Grassland, woodland, and rocky ground normally allow one tile per turn. Roads allow two. Check each tile along the route for encounters. Mountains block movement. Cross rivers on existing bridges or build new ones. Boats can come later.

The zoomable world map shows discovered terrain, settlements, landmarks, and custom markers. Select a discovered destination to follow a known route.

**Travel** advances one turn per second. **Fast travel** resolves the same turns rapidly. Warn players before fast travel that several turns may pass before they can react. In either mode, show a Stop button. A tap, click, or Escape also stops travel between turns. Stop automatically when a threat appears, an encounter begins, or the route becomes blocked.

Keep unexplored tiles dark. Dim previously explored tiles and show their last known terrain and structures. Show current conditions, including enemies and resources, on visible tiles. Owned buildings reveal their immediate surroundings. Watchtowers extend that view.

Start with a sight radius of seven tiles in daylight or by torchlight and four on an unlit night. Elevated ground adds four tiles in either case. Mountains, dense forests, and buildings obstruct sight.

## Turns and sleep

The world waits for the player to act. Start playtesting with 40 daylight turns followed by 20 nighttime turns.

| Turn cost | Actions |
| --- | --- |
| Free | Inspect tiles, buildings, loot piles, or the map. Manage inventory, assign inhabitants, choose skills and perks, or preview construction. |
| One turn each | Move, use a movement specialty, harvest, attack, wait, eat, collect loot, craft one item, or construct, upgrade, repair, or dismantle a building. |

Crops grow, forests recover, traders travel, and enemies can move or attack each turn, including while the player explores elsewhere. At a bed, rest for five or ten turns or sleep until sunrise. Nearby enemies prevent starting any of these options. Once asleep, the player stays safe until waking. Resolve every skipped turn, including damage to buildings, and summarize events on waking.

The hunger meter falls as turns pass. Eating replenishes it. Starvation gradually drains health. See [Food and recovery](resources.md#food-and-recovery) for thresholds and meal effects. Fatigue, cold, and poison are planned for later.

## Harvesting and construction

Select a resource tile for a quick harvest or play a short interaction for extra yield. See [Resources](resources.md) for gathering, crop growth, production chains, and storage.

Build on suitable adjacent tiles. Preview placement freely, then confirm to finish the structure immediately and advance one turn. Placing a keep founds a stronghold and lets you name it. See [Buildings](buildings.md) for access, material sources, upgrades, repairs, and ruins.

## Managing strongholds

Each stronghold has its own inhabitants, storage, buildings, and defenses. Carry stackable resources in limited inventory slots. Construction can also draw materials from nearby storage. Trade routes between strongholds are a future possibility.

Recruit inhabitants from the village and provide housing and food. Assign each one job at a time. Farmers plant and harvest crops, woodcutters gather nearby timber, and guards protect the stronghold at night.

The keep's influence determines which buildings belong to the stronghold. Upgrading the keep expands that area and raises the population cap. Housing and food supply also limit growth. See [Stronghold influence](buildings.md#stronghold-influence).

Each inhabitant occupies a tile and travels as turns pass. Their schedules include work, meals, leisure, and sleep. Guards can work night shifts. Designate work areas to control where workers gather resources. Workers deliver their harvest to nearby storage.

Food, housing, safety, and living conditions affect happiness. Happy inhabitants work more efficiently. Persistently unhappy inhabitants may leave. Food and accommodation cover upkeep initially. Wages for specialists are a possible later expense.

Each inhabitant has a name, appearance, starting proficiency, and one personality trait. For example, a hardworking farmer might produce more food and consume extra provisions.

Inhabitants can reach Master through work. Choose their perks when they qualify. Reassigning a farmer to guard duty preserves their Farming rank and practice progress. Inhabitants can die permanently in dangerous encounters. Recruit replacements from the village.

In a future release, inhabitants can join expeditions as companions, carry supplies, and contribute their specialties. Their settlement jobs stay vacant while they travel.

## Trade

Gold is the shared currency. Display it in a dedicated counter. Earn it through trade, quests, and monster rewards. Merchants hold limited stock and restock periodically. Local supply and demand affect prices. Selling large quantities of wood in one village gradually lowers what its merchants will pay for more.

## Boss rewards

Farming, trade, and ordinary expansion can continue without a hunt. Some bosses open routes to blocked regions or grant items needed for particular buildings. These unlocks persist in that world through player death.

## Demo scope

Include one recruitable inhabitant with a choice of all three jobs.

Play as an **Aldren (Human) Waldläufer** in the **Hedgelands**. The demo guarantees two promising founding sites, one trading village, one boss hunt, and a save you can return to. Dawnkin and Brammok are planned playable peoples. Briarwood and the Ashpeak Range are planned expansion regions. Farms, trade, and gear use in-game resources. Rival strongholds, village raids, and full armies are candidates for later builds.

## Enemy behavior

At night, zombies can approach the stronghold, enter through gaps, and damage exposed structures. Walls, gates, and natural barriers help protect the settlement.

Use local, rule-based decisions on enemy turns. Zombies investigate noise and pursue visible targets. Wild monsters defend their territory and can be escaped by retreating. The boss follows a route players can infer from clues and signals its heavy attack one turn ahead.

## Art and assets

Use the [Tiny Tiles asset pack by odiurd](https://odiurd.itch.io/tiny-tiles) for the game’s hand-drawn grayscale scenery. Use it as the reference for new sprites, including line weight, scale, and subtle ground shadows.

## Saving and world updates

Let players keep several independent worlds on their device. Autosave after every completed turn, including turns during travel and sleep. Support manual saves and file export and import so players can back up or transfer a world.

When an update adds a region, make it available in existing saves under the usual exploration and boss unlock rules. Preserve existing terrain, buildings, discoveries, and player progress.

## Tech and release

Build the free itch.io demo with React hosting Phaser 4, strict TypeScript, and Vite. See the [tech stack](tech-stack.md) for architecture, saves, and testing, and the [roadmap](roadmap.md) for nine playable milestones.

## Companion blueprints

- [Characters](characters.md)
- [Biomes](biomes.md)
- [Buildings](buildings.md)
- [Resources](resources.md)

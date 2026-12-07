# Tiny Strongholds

*Working title*

A turn-based medieval stronghold RPG with roguelike-inspired exploration in a persistent procedural world. Scout a region, pick where to settle, and turn a small keep into a base for trade, farming, and monster hunts. The demo is open-ended. Defeating a boss changes the region and leaves you free to keep playing.

## Core loop

- **Explore and settle.** Start in the seeded Hedgelands, where open fields and rough ground meet small woods, rocky foothills, a trading village, and ruins. Scout two viable sites before founding your keep. A riverside site favors farming and trade. A foothill site is easier to defend but has less room to expand.
- **Build and prepare.** Farm for provisions, trade for supplies, craft gear, and expand within the terrain around your keep. Start with a bed, a field, and one meaningful expansion per founding site.
- **Track and fight.** Follow rumors, tracks, and encounter clues in a boss dossier. Clues reveal routes, habits, or weaknesses so you can choose where to intercept a boss and what to bring. Start with one authored hunt whose clue locations vary by world seed.
- **Develop your character.** Carry gear and supplies in a small inventory. Unlock perks in scouting, combat, and stewardship. Monsters and random events make expeditions less predictable.
- **Decide when to sleep.** In-game turns advance the clock. Zombies make travel riskier after dark, and some clues are easier to find at night. Keep playing if the risk is worth it, or sleep in your stronghold to advance to morning.

## Demo scope

Play as an **Aldren (Human) Waldläufer** in the **Hedgelands**. The demo has two founding sites, one trading village, one boss hunt, and a save you can return to. Dawnkin and Brammok are planned playable peoples. Briarwood and the Ashpeak Range are planned expansion regions. Farms, trade, and gear use in-game resources. Rival strongholds, village raids, and full armies are candidates for later builds.

## Enemy behavior

Use local, rule-based decisions on enemy turns. Zombies investigate noise and pursue visible targets. Wild monsters defend their territory and can be escaped by retreating. The boss follows a route players can infer from clues and signals its heavy attack one turn ahead.

## Art and assets

Use the [Tiny Tiles asset pack by odiurd](https://odiurd.itch.io/tiny-tiles) for the game’s hand-drawn grayscale scenery. Use it as the reference for new sprites, including line weight, scale, and subtle ground shadows.

## Tech and release

- **Phaser + Vite + TypeScript.** Phaser renders the map and combat and handles the HUD, inventory, and dossier. Use Phaser’s built-in audio for music, ambience, and sound effects. Keep world generation, turns, combat rules, and economy in plain TypeScript. Persist the world seed and player progress in a versioned local save.
- **Vitest + Playwright.** Unit-test generation, turn rules, inventory, and save data. Browser-test founding a keep, sleeping until dawn, following a clue, and reloading progress.
- **Web first.** Publish a free browser demo on itch.io with comments enabled. Later, evaluate packaging the web build for Windows with Electron and distributing it through Steam.

## Companion blueprints

- [Characters](characters.md)
- [Biomes](biomes.md)

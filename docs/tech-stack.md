# Tiny Strongholds · Tech stack

The first release is a single-player browser game for desktop and phones. Players can complete the entire demo with touch in portrait or landscape. The [roadmap](roadmap.md) gives each milestone a playable acceptance check.

## Technology choices

| Area | Choice | Responsibility |
| --- | --- | --- |
| Application | React | Mount the game, manage its lifetime and display accessible HTML controls and panels |
| Game engine | Phaser 4 | Isometric map, camera, gestures, animations and audio |
| Simulation | TypeScript with strict mode | Seeded generation, actions, time, combat, and economy |
| Development and build | Vite | Development server and production web bundle with relative asset paths |
| Local saves | IndexedDB | Independent worlds, turn autosaves, and manual saves |
| Tests | Vitest and Playwright | Simulation rules and browser journeys respectively |
| Version control | Git and GitHub | Source, assets, and design history |
| Distribution | itch.io | Free browser demo for desktop and mobile browsers with comments enabled |

## Project layout

Start from the maintainer's Vite React TypeScript project and installed dependencies. React owns the host element. Mount one Phaser game when the host is ready and destroy it and its listeners on unmount. Renders and layout changes preserve the active world. Introduce directories as their systems become playable.

```text
docs/
assets/         Local Tiny Tiles artwork imported through Vite (see README)
rendering/      Shared bridge and water artwork
src/
  main.tsx      React startup and game host wiring
  core/         Shared clock, turn resolution, and random state
  world/        Generation, terrain, routes, and visibility
  characters/   Progression, inhabitants, and equipment
  buildings/    Placement, influence, and settlement operations
  resources/    Inventory, gathering, recipes, and trade
  combat/       Encounters and enemy turns
  rendering/    Phaser scenes, camera, sprites, and animation
  ui/           Input, HUD, panels, and accessibility settings
  saves/        IndexedDB, migrations, import, and export
tests/
```

## Turn resolution

Map touch, mouse, and keyboard input to the same player actions. The simulation validates each action, applies its cost, and reports what changed. Phaser presents the result. A free inspection, canceled preview, or rejected action leaves the clock alone.

Resolve each elapsed turn through the same rules during walking, travel, sleep, and batch crafting. Check both tiles of a two-tile move before resolving the enemy phase once. Break fast travel into interruptible steps so a stop request can take effect between turns. Update HUD values when state changes.

Keep world coordinates independent of screen pixels. Cull offscreen artwork and measure frame time on phones while panning a populated region. Crops, residents, and enemies outside the camera still follow the shared clock.

## Responsive layout and controls

- Size the game to its available container, including the itch.io embed. Recalculate camera bounds, input coordinates, and safe areas on resize, rotation, or browser toolbar changes. Preserve the selected tile, camera position, and open panel.
- On wide screens, place details beside the map. On narrow screens, use a compact status row and a collapsible bottom panel for tile actions. Let dense screens such as inventory and trade use the full viewport with scrolling and a reachable Close action.
- Keep health, hunger, time, and travel cancellation clear of cutouts and gesture areas. Start with 44 × 44 CSS pixel touch targets for controls. Keep text readable independently of map zoom. Pair grayscale cues with shapes, labels, or icons.
- Tap or click a highlighted destination to move. Drag to pan and pinch to zoom. Provide zoom buttons and a recenter control. Resolve taps on release and suppress the tap after a drag, pinch, or canceled gesture.
- Make every action available without hover, right-click, or a hardware keyboard. Only the top panel receives input. Closing a panel or stopping travel consumes that gesture so it cannot also move the character.
- On app switching, pause automatic input and cancel unfinished gestures. Resume at a completed turn boundary. Time spent outside the game costs zero turns.

## Save integrity

Persist the world seed, generation and save versions, random state, turn, discoveries, changed terrain, entities, inventory, gold, and progress. Commit each completed turn's changes and its turn number together. Keep writes ordered and retain the last successful save if a write fails. Surface save failures with a retry option.

Save progress through multi-turn actions so reloading cannot duplicate output or skip elapsed turns. Validate imported files and migrate older saves before replacing any existing data. Verify that a region update preserves settled land and that an exported world can be restored on a different device.

## Verification

Use Vitest for seed reproducibility, turn costs, visibility, inventory limits, and migration fixtures. Use Playwright for mouse and touch journeys at 360 × 800, 800 × 360, 390 × 844, 844 × 390, and 1280 × 720 CSS pixels. Check that controls stay reachable, text fits, panels scroll, and map gestures spend zero turns.

Before release, run the embedded build on an iPhone in Safari and an Android phone in Chrome. Test rotation during placement, the on-screen keyboard during naming, app switching during travel, save reload, file export and import, and audio after a user gesture.

See the decisions on [simulation ownership](adr/0004-simulation-and-presentation.md) and [local saves](adr/0005-local-world-saves.md).

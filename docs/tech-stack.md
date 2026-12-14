# Tiny Strongholds · Tech stack

Tiny Strongholds is a single-player Godot game for Android phones. Players can complete the entire demo by touch in landscape only. The [roadmap](roadmap.md) gives each milestone a playable acceptance check.

## Technology choices

| Area | Choice | Responsibility |
| --- | --- | --- |
| Engine | Godot 4.8 stable, Mobile renderer | 2D scenes and Android export |
| Simulation | Statically typed GDScript, RefCounted objects | Seeded generation, actions, time, combat and economy |
| World | Isometric TileSet, TileMapLayer, Camera2D | Terrain, scenery, panning and zoom |
| Animation and light | AnimatedSprite2D, AnimationPlayer, CanvasModulate, PointLight2D | Characters, construction, day/night tint and torches |
| Interface | CanvasLayer, Control and containers | Touch input, HUD, menus and accessible controls |
| Audio | AudioStreamPlayer, AudioStreamPlayer2D and buses | Music, ambience and positional effects |
| Local saves | FileAccess under `user://` | Independent worlds, turn autosaves and manual saves |
| Tests | GUT in headless Godot and Android device checks | Rule tests, scene checks and player journeys |
| Distribution | Godot Android export preset | Debug and release APKs |

## Project layout

[Ticket 01](../.scratch/hedgelands-demo/issues/01-initialize-the-game.md) adds the main scene to the existing root project. Record the exact Godot 4.8 build, matching export templates and a compatible GUT version. Record the Android SDK and JDK setup, test command and export steps in the README. Track project settings, scenes, scripts and the Android preset in Git. Keep import caches, signing keys and credentials local.

Introduce directories as their features arrive.

```text
project.godot
docs/
assets/         Local Tiny Tiles artwork imported by Godot (see README)
src/
  core/         Shared clock, turn resolution and random state
  world/        Generation, terrain, routes and visibility
  characters/   Progression, inhabitants and equipment
  buildings/    Placement, influence and settlement operations
  resources/    Inventory, gathering, recipes and trade
  combat/       Encounters and enemy turns
  rendering/    World scenes, camera, sprites, lighting and effects
  ui/           Input, HUD, panels and accessibility settings
  saves/        World files, migrations, import and export
tests/
```

## Turn resolution

Map gestures and controls to player actions. The simulation validates each action, applies its cost and reports what changed. Scenes consume those results to refresh the map and HUD. Free inspection, canceled previews and rejected actions leave the clock alone. Animation callbacks and frame time never advance the simulation.

Resolve each elapsed turn through the same rules during walking, travel, sleep and batch crafting. Check both tiles of a two-tile move before resolving the enemy phase once. Use AStarGrid2D for route planning and revalidate each step against current movement rules and costs. Let players interrupt travel between turns.

Keep tile coordinates independent of screen pixels. Use tile layers for the 256 × 256 region and reserve individual scene nodes for actors and interactive effects. Cull offscreen visuals while crops, residents and enemies follow the shared clock. Measure panning and zoom on a populated region before adding chunk streaming.

Apply day/night tint to the world and keep the HUD on its own canvas. Torchlight, shadows and particles are visual feedback. The simulation decides which tiles are visible, and fog must conceal undiscovered content even inside a light's radius.

## Responsive layout and controls

- Size the game to its Godot viewport. Recalculate camera bounds, input coordinates, and safe areas on resize, rotation, or keyboard changes. Preserve the selected tile, camera position, and open panel.
- On wide screens, place details beside the map. On narrow screens, use a compact status row and a collapsible bottom panel for tile actions. Let dense screens such as inventory and trade use the full viewport with scrolling and a reachable Close action.
- Keep health, hunger, time, and travel cancellation clear of cutouts and gesture areas. Start with 44 × 44 logical unit touch targets for controls. Keep text readable independently of map zoom. Pair grayscale cues with shapes, labels, or icons.
- Tap a highlighted destination to move. Drag to pan, pinch to zoom and double-tap the map to recenter at the current zoom. Allow a short interval after release to distinguish single taps from double-taps. Suppress selection after dragging, pinching, recentering or canceling a gesture.
- Make every action available by touch. Only the top panel receives input. Android Back closes the topmost panel first. Closing a panel or stopping travel consumes that gesture so it cannot also move the character.
- On app switching or a Godot application pause notification, pause automatic input and cancel unfinished gestures. Resume at a completed turn boundary. Time spent outside the game costs zero turns.

## Save integrity

Persist the world seed, generation and save versions, random state, turn, discoveries, changed terrain, entities, inventory, gold, and progress. Commit each completed turn's changes and its turn number together. Write a temporary snapshot per world, validate it and promote it while retaining the previous complete snapshot. On restart, recover the latest valid complete turn. Keep writes ordered and retain the last successful save if a write fails. Surface save failures with a retry option.

Save progress through multi-turn actions so reloading cannot duplicate output or skip elapsed turns. Validate imported files and migrate older saves before replacing any existing data. Verify that a region update preserves settled land and that an exported world can be restored on a different device.

Use an Android integration for the share sheet and document picker. Keep platform calls separate from save validation and migration.

## Verification

Run GUT headlessly for seeded generation, turn costs, inventory, visibility and migration fixtures. Test interrupted writes and recovery. Exercise storage, graphics and touch on Android. Start with 800 × 360 and 844 × 390 logical units in both landscape orientations. Check safe areas, input accuracy, readable text, panels and gesture cancellation.

Install a debug APK on a physical Android phone early. Repeat the player journeys with the release APK before distribution. Test offline launch, Android Back, rotation during placement, keyboard entry, backgrounding during travel, save reload, export through the share sheet, import with the document picker and audio interruption recovery.

See the decisions on [simulation ownership](adr/0004-simulation-and-presentation.md) and [local saves](adr/0005-local-world-saves.md).

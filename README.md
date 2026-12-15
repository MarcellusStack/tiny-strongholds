# Tiny Strongholds

A turn-based stronghold RPG for Android. The player explores a seeded world, founds a keep and tracks a regional boss.

## Development

Install the [artwork](#artwork) before opening the root `project.godot` in Godot **4.8.stable.official.6b1d9928d** (standard build, typed GDScript, Mobile renderer). Press F5. Tap a diamond to highlight it and read its coordinates.

### Smoke test

Extract only `addons/gut` from [GUT 9.6.1](https://github.com/bitwes/Gut/releases/tag/v9.6.1) into the project's `addons/gut`. With the editor closed, run these commands from the repository root. Substitute the Godot console executable for `godot` on Windows.

```sh
godot --headless --path . --import
godot --headless --path . -s addons/gut/gut_cmdln.gd -gdir=res://tests -gexit
```

### Android debug APK

1. Install the matching **4.8.stable** Android templates in **Editor → Manage Export Templates**.
2. Install OpenJDK 17 (tested with Microsoft 17.0.17) and the [Android SDK](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html). In Android Studio's SDK Manager install Android 36, Build-Tools 36.0.0, Platform-Tools and Command-line Tools (latest). Set **Editor Settings → Export → Android** to the JDK and SDK root directories. Add the SDK's `platform-tools` to PATH.
3. Create `dist/`, start an x86_64 emulator or connect an arm64 phone with USB debugging authorized, then run

```sh
godot --headless --path . --export-debug Android dist/tiny-strongholds.apk
adb devices
adb install -r dist/tiny-strongholds.apk
```

The opening world uses seed `Aldren`. Tap the seed, enter up to 12 characters and tap Start. Leave it unchanged to restart, or tap Random for a fresh seed. Seeds are case-sensitive and reproduce the starting layout within this release. Record the seed to replay it after quitting.

Check that the idle knight starts selected at (129, 128) as an Aldren (Human) Waldläufer. Tap the village at (128, 128), switch home and back, then rotate 180°. Check that selection survives both changes. Tap Close to clear it. Select a tile again and press Android Back to dismiss it. Pinch to zoom and drag to pan. Double-tap to return to the player at the same zoom without changing selection.

Repeat in the other landscape orientation. Compare terrain boundaries after restarting the same seed and after choosing Random. Tap low slopes (walkable foothills, elevation 1) and pointed peaks (impassable mountains, elevation 2). Flat land is elevation 0. Dark ground is rough, tufts mark brush and pines mark woodland. Keep signing keys and export credentials local.

On seed `Aldren`, pan southeast from the village to (139, 128). Tap the bridge and both banks to check that each is walkable. Tap the ripples at (139, 127) to check that water is impassable. Rotate 180° and repeat.

### Project references

- [Game blueprint](docs/blueprint.md)
- [Technical decisions and device checks](docs/tech-stack.md)
- [Playable milestones](docs/roadmap.md)
- [Demo specification](.scratch/hedgelands-demo/spec.md) and [implementation tickets](.scratch/hedgelands-demo/issues/)

## Godot AI MCP

The project enables [Godot AI](https://github.com/hi-godot/godot-ai) 4.6.1 in the editor. Install [uv](https://docs.astral.sh/uv/) on each development machine. Reopen the project after installing the add-on. The editor must be running for live scene tools.

This workstation uses a local, Git-ignored `.codex/config.toml` with a pinned `godot-ai attach` command. On another machine, use the Godot AI dock's **Clients & Tools** to obtain the matching Codex command. Keep the client and add-on versions and ports in sync. Reload Codex after configuration and use `session_manage(op="list")` to confirm the project path before editing.

## Artwork

Extract [Tiny Tiles by Odiurd](https://odiurd.itch.io/tiny-tiles) into `assets/` at the project root. Keep the licensed files outside Git. The Android preset includes these textures explicitly.

- `assets/Characters/Knight/chr_knight_idle.png`
- `assets/Environment/Terrain/Main/env_terrain_main.png`
- `assets/Environment/Terrain/Main/env_terrain_water.png`
- `assets/Environment/Buildings/Village/env_buildings_village.png`
- `assets/Environment/Terrain/Trees/env_trees_pines.png`
- `assets/Environment/Terrain/Grass/env_grass_a.png`
- `assets/Environment/Terrain/Hills/env_hills_a.png`
- `assets/Environment/Terrain/Mountains/env_mountains_a.png`

Retry repeats the load in place. If the named file is absent from an APK, restore the file, reimport and rebuild. To exercise recovery offline in a test copy, temporarily set `terrain_path` to `"res://missing.png"` in `_ready()` before calling `_load_art()` and restore the original path on the Retry button’s `button_down` signal. Export, enable airplane mode and verify that Retry shows the map and the first tap selects a tile in each landscape orientation.

# Tiny Strongholds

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

Rotate the phone to landscape to play Tiny Strongholds. Tap the center tile (1, 1), switch home and back, then rotate 180°. Check that selection survives both changes. Tap the right corner (2, 0), then outside the map. The corner should stay selected. Tap Close and check that the highlight disappears. Select a tile again and press Android Back to dismiss it. Repeat in the opposite landscape orientation. Keep signing keys and export credentials local.

## Artwork

Extract [Tiny Tiles by Odiurd](https://odiurd.itch.io/tiny-tiles) into `assets/` at the project root. Keep the licensed files outside Git. Godot imports these three textures for the opening scene and the Android preset includes them explicitly.

- `assets/Environment/Terrain/Main/env_terrain_main.png`
- `assets/Environment/Buildings/Village/env_buildings_village.png`
- `assets/Environment/Terrain/Trees/env_trees_pines.png`

Retry repeats the load in place. If the named file is absent from an APK, restore the file, reimport and rebuild. To exercise recovery offline in a test copy, temporarily set `terrain_path` to `"res://missing.png"` in `_ready()` before calling `_load_art()` and restore the original path on the Retry button’s `button_down` signal. Export, enable airplane mode and verify that Retry shows the patch and the first tap selects a tile in each landscape orientation.

## Browser prototype

Before running Vite or the browser tests, extract [Tiny Tiles by Odiurd](https://odiurd.itch.io/tiny-tiles) into `src/assets/`. The artwork stays outside Git. The opening scene uses these files.

- `src/assets/Environment/Terrain/Main/env_terrain_main.png`
- `src/assets/Environment/Terrain/Main/env_terrain_water.png`
- `src/assets/Environment/Terrain/Grass/env_grass_d.png`
- `src/assets/Environment/Terrain/Hills/env_hills_a.png`
- `src/assets/Environment/Terrain/Mountains/env_mountains_a.png`
- `src/assets/Environment/Terrain/Trees/env_trees_oaks.png`
- `src/assets/Environment/Terrain/Trees/env_trees_pines.png`
- `src/assets/Environment/Buildings/Village/env_buildings_village.png`
- `src/assets/Characters/Knight/chr_knight_idle.png`

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

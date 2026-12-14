# Tiny Strongholds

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

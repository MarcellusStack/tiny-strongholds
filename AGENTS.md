# AGENTS.md

## Godot development

- Open the root `project.godot` in Godot 4.8 stable. Keep the **Mobile** renderer and typed GDScript. Android is the only release target. Follow [the tech stack](docs/tech-stack.md) and the active ticket's acceptance criteria.
- Use the matching local Godot skills for the work, especially GDScript, scenes, tilemaps, UI, headless testing and export. Keep source under `src/` and tests under `tests/`. Preserve licensed artwork and generated resource UIDs. Keep editor caches, credentials and machine-specific MCP configuration out of Git.
- Keep turn rules and seeded state independent of the scene tree. Scenes translate touch input into actions and render results. Animations, camera movement, rotation and background time never advance the clock.
- Use TileMapLayer for terrain and Camera2D for navigation. Keep the HUD on a separate CanvasLayer with responsive Control containers. Check safe areas, touch targets and gesture cancellation in both landscape orientations.

## Editor and verification

- When Godot AI MCP is available, check the active editor's project path before making changes. Select the Tiny Strongholds session if several editors are connected. Inspect the scene tree and editor errors after scene changes. Avoid overwriting unsaved editor work.
- If MCP is unavailable, use Godot's CLI for supported checks. With the editor closed, run `godot --headless --path . --import` to validate imports. Substitute the installed console executable when Godot is outside PATH. Check the log for script and resource errors.
- Once GUT is installed, run the relevant headless tests for rule and persistence changes. Exercise visual changes with the Mobile renderer. Report what ran and which Android device checks remain. Headless checks cannot verify lighting, touch or GPU performance.

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/` in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

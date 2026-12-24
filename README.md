# Tiny Strongholds

A turn-based stronghold RPG for desktop and mobile browsers. Explore a seeded isometric world with a mouse or touch in portrait and landscape.

## Development

Use Node.js 22.23 or newer and npm. Extract [Tiny Tiles by Odiurd](https://odiurd.itch.io/tiny-tiles) into the root `assets/` folder. The licensed files stay outside Git. Check that `assets/Environment/Terrain/Main/env_terrain_main.png` and `assets/Characters/Knight/chr_knight_idle.png` exist.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. To try the game on a phone on your trusted local network, run `npm run dev -- --host` and open the network URL. Share a world with a seed such as `/?seed=Aldren`.

Tap or click a gold tile to walk. Hold to inspect, drag to pan and pinch or use the zoom buttons to adjust the view. Recenter returns to your character.

Enemies move up to one tile per turn. Zombies pursue you within five tiles while they can see you. Behind cover, chopping or mining within seven tiles draws them toward the sound for up to three turns. Wolves defend a four-tile radius around their starting tile and head back when you retreat or break sight.

Tap an enemy beside you, marked in red, to compare health, then choose **Attack**. You deal 10 damage per turn. Zombies have 30 health and hit for 8. Wolves have 20 and hit for 6. Any enemy that can reach you after your action strikes back. A blocked corner stops attacks both ways. Walk out of reach to retreat. A two-tile move avoids enemies you can see where it can. Otherwise an enemy beside the first tile stops you there.

A hit that leaves you at zero health defeats you. Restore a manual save or start a new adventure.

Open Map, select a discovered tile and choose Travel to follow a known route at one turn per second. For four turns per second, choose Fast travel and confirm the warning. Canceling costs no turns. At either speed, tap anywhere, click or press Escape to stop. Switching apps also stops travel.

In **Inventory**, choose **Light torch** to see seven tiles at night, plus four on elevated ground. Each turn spent lit uses one of 30 turns, even in daylight. **Extinguish torch** saves the remaining light. Switching costs no turns.

Open **Inventory** to see your tool belt. Hold on visible woodland, rough ground, foothills, surface ore, or water to see the selected tool or which one you need. Tools take no slots and never wear out.

Use **Quick mine** with a pickaxe on your tile or an adjacent tile. Rough ground and foothills yield stone. Surface ore yields iron ore instead. Each turn gives one unit until the deposit runs out after three strikes.

Select woodland underfoot or hold on neighboring woodland. **Quick chop** takes one turn and removes one of three trees. Aldren collects two wood per tree, including one bonus wood. If the wood won't fit, the tree stays and no turn passes. The last chop leaves grass for building.

Choose **Manual chop**, **Manual mine**, or **Manual fish** to try for one extra unit. Swing when the marker reaches the center band, strike the marked rock, or reel when the float dips. A miss gives the quick yield. Either result costs one turn. Waiting for the cue or canceling costs nothing.

After a chop, one tree returns every 20 turns until all three are back. Standing on the tile or building there pauses growth. Trees grow beyond your sight, but the map shows what you last saw until you return.

Select a stack to see its limit. Choose a smaller quantity to split it, then select an empty slot or a matching stack. Any excess stays in the original slot. Packing saves automatically and costs no turns.

Start creates a fresh adventure, even with the same seed. Worlds lists adventures saved in this browser profile. Choose one by seed, ID, day, turn and position, or bookmark its URL to return directly. A new world and each completed turn save locally in IndexedDB. If autosaving fails, use Retry save before switching.

In **Worlds**, choose **Save manually** to keep one snapshot of the current adventure. Later turns leave it intact. **Restore** rolls the adventure back to that snapshot. **Export** downloads the snapshot as JSON. On another device, choose **Worlds → Import file** to open it. If the seed and world ID already match a local adventure, confirm replacement of its autosave or cancel to keep playing. The local manual snapshot stays intact.

## Verification and release

```sh
npx playwright install chromium --only-shell
npm test
npm run lint
npm run build
npm run preview
```

Vitest runs the TypeScript world tests and Playwright journeys in Chromium. The Vite build outputs a static site under `dist/` with relative asset URLs. Test the embedded build on desktop, Android Chrome and iPhone Safari before publishing.

- [Game blueprint](docs/blueprint.md)
- [Technical decisions and responsive controls](docs/tech-stack.md)
- [Playable milestones](docs/roadmap.md)
- [Demo specification](.scratch/hedgelands-demo/spec.md) and [implementation tickets](.scratch/hedgelands-demo/issues/)

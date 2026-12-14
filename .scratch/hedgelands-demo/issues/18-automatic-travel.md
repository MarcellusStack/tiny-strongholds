# 18: Automatic travel

**What to build:** Choose a discovered destination and follow a known route at one turn per second.

**Blocked by:** 12 Terrain movement advantages, 15 World turn simulation, 17 World map

**Status:** ready-for-agent

**Milestone:** 2 · Hedgelands demo

- [ ] Use AStarGrid2D for known routes and validate each step against current terrain, shortcuts and turn costs. Pause between turns on Stop, tap or app switching.
- [ ] Stop on a threat, encounter or blocked route. Consume the cancel gesture and report why travel ended.
- [ ] Test canceling mid-route, unreachable destinations and remaining stationary while backgrounded.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

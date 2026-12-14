# 11: Tile movement

**What to build:** Select a highlighted neighboring tile to walk in any of eight directions.

**Blocked by:** 10 Introduce the player

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [ ] Highlight legal destinations and prevent movement through water, mountains, solid obstacles and blocked diagonal corners.
- [ ] Rejected inputs leave position intact. Each accepted gesture commits one move.
- [ ] Test all directions, corners, map edges and rapid repeated taps.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

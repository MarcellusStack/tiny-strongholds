# 10: Introduce the player

**What to build:** Start as an Aldren (Human) Waldläufer at the trading village.

**Blocked by:** 09 Generate settlements and landmarks

**Status:** ready-for-agent

**Milestone:** 1 · Hedgelands demo

- [x] Place the character on accessible ground near the village with a clear first move and center the view.
- [x] Show the player with an AnimatedSprite2D idle animation and a readable starting identity over terrain.
- [x] Verify valid spawn and visible selection across different seeds and landscape orientations.
- [x] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.

## Comments

Godot 4.8 passed 18 GUT tests, including spawn checks on five seeds. Verified the idle knight and selection on Windows Mobile (D3D12) and the Pixel 9a emulator at 90° and 270° with Aldren and 2374831396. Tapped the village and reselected the player. The emulator used GLES3 and logged shader link errors as in ticket 09. Physical phone performance remains unverified.

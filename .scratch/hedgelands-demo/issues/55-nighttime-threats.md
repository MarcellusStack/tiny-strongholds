# 55: Nighttime threats

**What to build:** Recognize increased nighttime danger and regain control when traveling into danger.

**Blocked by:** 16 Day and night cycle, 52 Enemy behavior, 53 Turn-based combat

**Status:** ready-for-agent

**Milestone:** 5 · Hedgelands demo

- [ ] Show zombies threatening nighttime routes and apply local behavior through dusk and dawn.
- [ ] Stop both travel modes at danger and prevent starting rest near enemies wherever those actions are available.
- [ ] Test an approaching zombie at dusk and verify stopping spends no extra turn.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

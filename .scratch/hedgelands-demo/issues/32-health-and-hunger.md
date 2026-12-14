# 32: Health and hunger

**What to build:** Track hunger, eat supplies and recover health.

**Blocked by:** 24 Player inventory

**Status:** ready-for-agent

**Milestone:** 3 · Hedgelands demo

- [ ] Start at 100 and lose one hunger point every two turns. Apply the documented well-fed, normal, hungry and starving thresholds.
- [ ] Apply food effects, medicinal herbs and gradual starvation damage. Walking alone gives no healing.
- [ ] Test threshold crossings, consumption costs and capped recovery after a meal.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

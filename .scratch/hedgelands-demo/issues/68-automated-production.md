# 68: Automated production

**What to build:** Assign a resident to run a production recipe during work hours.

**Blocked by:** 43 Processing buildings, 44 Cooking and milling, 67 Inhabitant professions

**Status:** ready-for-agent

**Milestone:** 7 · Hedgelands demo

- [ ] Draw available inputs from nearby storage and deliver completed goods. Report missing supplies, blocked access or full storage.
- [ ] Pause when off duty or reassigned. Manual operation remains available without duplicating output.
- [ ] Compare production while present and away. Reload during work and verify quantities.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 41: Beds and resting

**What to build:** Use a wilderness bed or designate a home bed in a stronghold.

**Blocked by:** 16 Day and night cycle, 37 Building interactions

**Status:** ready-for-agent

**Milestone:** 4 · Hedgelands demo

- [ ] Offer five turns, ten turns or until sunrise. Reject unsafe starts. Wilderness sleep preserves a selected home bed.
- [ ] Resolve every skipped turn and report events on waking. The player sleeps safely through later danger.
- [ ] Test sunrise across the day boundary, interrupted reload and the selected home bed.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

# 71: Game audio

**What to build:** Hear music, ambience and action feedback on desktop and phones.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 9 · Hedgelands demo

- [ ] Start audio from a user gesture and provide independent music and effects controls plus mute.
- [ ] Respect volume settings during scene changes and app switching. Keep important events readable while muted.
- [ ] Test enabling audio, muting, backgrounding and resuming without duplicate playback.
- [ ] Verify the journey with a desktop pointer and phone touch in both landscape orientations. Cover the observable outcome with Vitest or Playwright.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

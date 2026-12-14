# 71: Game audio

**What to build:** Hear music, ambience and action feedback through Godot audio buses on Android.

**Blocked by:** 15 World turn simulation

**Status:** ready-for-agent

**Milestone:** 9 · Hedgelands demo

- [ ] Use AudioStreamPlayer for music and positional audio for world effects. Provide independent music and effects controls plus mute.
- [ ] Respect volume settings during scene changes and app switching. Keep important events readable while muted.
- [ ] Test enabling audio, muting, backgrounding and resuming without duplicate playback.
- [ ] Verify the journey on Android in both landscape orientations. Cover game rules with headless GUT tests or verify the Godot scene through on-device interaction.
- [ ] Reload after the action and verify the resulting world state and turn cost are preserved.

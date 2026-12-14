# 01: Initialize the game

**What to build:** Open the existing Godot 4.8 stable project at the repository root. Use typed GDScript, the Mobile renderer and an Android export preset. Launch an interactive 2D main scene.

**Blocked by:** None (can start immediately)

**Status:** resolved

**Milestone:** 1 · Hedgelands demo

- [x] A clean launch shows one scene with an interactive target that visibly responds once per tap.
- [x] Reloading the scene keeps a single input response per tap. Rotation preserves the current scene state.
- [x] Document the engine version, matching export templates, Android SDK and JDK setup, GUT version, test command and APK export steps in the README.
- [x] Run a headless GUT smoke test and install a debug APK on Android. Verify launch, touch input and background/resume in portrait and landscape.

## Comments

2026-12-14 — GUT passed all nine assertions. The debug APK passed launch, tap, drag cancellation, rotation and background/resume checks on a Pixel 9a Android emulator using the Compatibility fallback. Forward Mobile ran on desktop. Physical Android testing remains open.

# 23: Save migrations

**What to build:** Open an older world after a new region becomes available.

**Blocked by:** 20 Local autosaving

**Status:** resolved

**Milestone:** 2 · Hedgelands demo

- [x] Use a versioned fixture to attach a region while retaining existing geography, buildings, progress and discoveries.
- [x] Repeated loading adds the region once. Failure preserves the original and offers recovery.
- [x] Test a migrated fixture, repeat loading, interrupted migration and a newer unsupported version.
- [x] Verify the journey with a desktop pointer and phone touch in portrait and landscape. Cover the observable outcome with Vitest or Playwright.

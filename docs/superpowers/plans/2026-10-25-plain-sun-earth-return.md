# Plain Sun and Sequenced Earth Return Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore the flat glowing yellow Sun and make My Projects fade out before the camera travels to and zooms toward Earth.

**Architecture:** Keep the Journey's existing scroll progression and fixed outer return/contact boundaries. Add named interior return checkpoints (`catalogFadeEnd: .91`, `earthArrival: .922`, `earthZoomEnd: .93`) shared by catalog presentation and scene timing; retain the existing glow sprite and unrelated cloud effects.

**Tech Stack:** Static vanilla JavaScript, Three.js (vendored), Playwright browser checks, Node test runner.

**Spec:** [WORKFLOW_STATE.md — Plain Sun and sequenced Earth return](../../WORKFLOW_STATE.md#planner-follow-up--plain-sun-and-sequenced-earth-return-2026-10-25)

## Global Constraints

- Keep My Projects return start at `.90`, return/contact boundary at `.94`, and direct `#projects` entry behavior.
- Use a flat Sun `MeshBasicMaterial` color `0xffd8a0`; retain the separate `0xffcf88` halo.
- Catalog fade completes before camera travel; Earth arrival precedes a distinct closer zoom; keep Earth in-frame through zoom completion.
- Reduced motion keeps the catalog presentation/camera still for `.90 <= p < .94`, then snaps to the Contact/city pose.
- Preserve project loading, pagination, JSON detail reading, responsive layouts, and unrelated shaders.

## Review Focus

- Orbit and zero-orbit timelines share the same `.90` return and `.94` Contact boundaries.
- Pointer focus cannot pin the fading catalog; keyboard-visible focus transfers to `#scroll-cue` without moving scroll position.
- Reduced-motion layout remains readable and does not animate the camera or fade the catalog during the return interval.
- Project links, pager behavior, and JSON loading remain unchanged.
- Earth projection stays nonempty and inside the viewport at zoom start, midpoint, and completion.

### Task 1: Restore the Sun and sequence the return

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Modify: `assets/journey-v2/scene.js`
- Modify: `assets/journey-v2/app.js`
- Modify: `index.html`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interfaces:**
- `buildProjectLayout(projectIds)` returns stable `catalogFadeEnd`, `earthArrival`, and `earthZoomEnd` values plus the existing `returnStart` and `returnEnd` values for every project count.
- `JourneyScene` consumes those named boundaries for the camera, solar fade, and reduced-motion pose; its Sun material is a flat `MeshBasicMaterial` and retains the existing glow sprite.
- `updatePresentation(progress)` uses the same fade boundary and transfers keyboard-visible catalog focus to `#scroll-cue` with `preventScroll` before fading the catalog.

- [ ] **Step 1: Add failing layout and browser assertions**
- Assert `returnStart === .90`, `catalogFadeEnd === .91`, `earthArrival === .922`, `earthZoomEnd === .93`, and `returnEnd === .94` for orbit and zero-orbit layouts.
  - In the browser test, assert the Sun uses the historical flat material/color and separate halo, with no surface shader uniforms/reveal.
  - Sample before, at, and after catalog fade completion, Earth arrival, and zoom completion. Verify catalog camera stability through fade, later camera travel toward Earth, distinct Earth zoom with increasing projected diameter and in-frame bounds, plus reverse scrubbing.
  - Cover both orbit and no-orbit layouts, pointer focus, keyboard focus transfer with unchanged `scrollY`, reduced-motion hold/snap, and direct `#projects` entry.
- [ ] **Step 2: Run the focused checks and confirm the new assertions fail**
  - Run: `node --test tests/journey-v2/project-layout.test.mjs`
  - Run: `$env:JOURNEY_BASE_URL='http://127.0.0.1:4173/'; $env:JOURNEY_PLAYWRIGHT_MODULE='file:///C:/Users/Hazwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs'; node tests/journey-v2/my-projects-stage.browser.mjs`
  - Expected: the new phase-order, flat-Sun, and fade/travel/zoom assertions fail against the current overlapping return and procedural material.
- [ ] **Step 3: Implement the flat Sun and staged return**
  - Add the named interior phase values to `buildProjectLayout` without changing `.90`/`.94`.
  - Replace the Sun's procedural `ShaderMaterial` with the historical flat `MeshBasicMaterial` and remove Sun-only shader uniforms, reveal state, and per-frame writes. Keep its glow sprite and group-level fade.
  - Hold the catalog camera through the end of its fade, travel to the Earth-facing pose, then zoom closer before the existing Contact/city handoff.
  - Move the visual return message to begin after catalog fade completion. At normal motion, move `:focus-visible` catalog focus to `#scroll-cue` at `.90`; at reduced motion, retain the static catalog until `.94` and transfer focus immediately before it leaves.
- [ ] **Step 4: Run focused checks**
  - Run: `node --test tests/journey-v2/project-layout.test.mjs`
  - Run: `$env:JOURNEY_BASE_URL='http://127.0.0.1:4173/'; $env:JOURNEY_PLAYWRIGHT_MODULE='file:///C:/Users/Hazwan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs'; node tests/journey-v2/my-projects-stage.browser.mjs`
  - Expected: all phase ordering, focus, Sun, Earth bounds, responsive, direct-entry, and reduced-motion assertions pass.
- [ ] **Step 5: Run the full Journey V2 unit suite and syntax/whitespace checks**
  - Run: `node --test tests/journey-v2/*.test.mjs`
  - Run: `node --check assets/journey-v2/scene.js; node --check assets/journey-v2/app.js; node --check assets/journey-v2/project-layout.js`
  - Run: `git diff --check`
  - Expected: all tests and checks pass; project data/reader files remain unchanged.
- [ ] **Step 6: Commit the scoped implementation**
- Commit only the listed product and test files with message `fix(journey): restore plain Sun and sequence Earth return`.

## Plan Review

- One task is appropriate because the Sun material, return camera phases, catalog fade, and browser assertions share the Journey scene lifecycle and phase boundaries.
- The designer proposed a zoom completion near `.94`; this plan ends the Earth zoom at `.93` so Earth remains visible at the measured zoom-complete sample, then preserves the existing `.94` Contact/city pose.
- Reduced-motion policy keeps the static catalog fully available through the return interval; focus moves only at `.94` in that mode.

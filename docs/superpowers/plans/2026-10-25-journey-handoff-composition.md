# Journey Handoff Pacing and Celestial Composition Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slow the Solar System→Sun and My Projects→Earth camera handoffs, while giving the project reader and My Projects catalog a wider right column and a larger, more visible celestial subject.

**Architecture:** Keep the existing normalized Journey timeline and panel demand mapping. Top up the catalog camera interval to at least 1.5 viewport heights and, after the latest cinematic-return follow-up, the My Projects return interval to at least 4.5 viewport heights after panel-content demands are composed. Preserve project data and loading behavior.

**Tech Stack:** Static HTML/CSS, vanilla JavaScript, existing vendored Three.js, Node test runner, Playwright browser checks.

**Spec:** `WORKFLOW_STATE.md` sections `Planner Follow-up — Journey Handoff Pacing and Composition`, `Debate Notes — Journey Handoff Pacing and Composition`, `Designer Guidance — Reader and Catalog Composition`, and `Controller Rulings — Journey Handoff Pacing and Composition`.

## Global Constraints

- Keep `projectsStageStart` at `.83` with orbit chapters and `.535` with zero orbit chapters; keep the return boundaries `.90/.91/.922/.926/.93/.94`.
- Require at least `1.5 × innerHeight` main-root scrolling across `catalogCameraStart → projectsStageStart`, and `4.5 × innerHeight` across `.90 → .94` after Task 6 supersedes Task 5's earlier 2.25× target.
- Compose project-content durations first, then top up each camera interval only by its remaining deficit; overlapping content requirements are max constraints, not additive floors.
- Set `catalogCameraStart` to `.818` with orbit chapters and `.48` with zero orbit chapters.
- On split reader/catalog layouts, start the reader and catalog near `48vw`; preserve `var(--gutter)` at the right edge.
- Keep the selected planet intentionally cropped past the left viewport edge, with its right limb near `42vw` and at least `max(24px, 3vw)` before reader copy.
- Increase rendered planet and Sun diameters by `1.10×` where viewport caps allow; exclude halos from size measurements. Keep the Sun centered in its existing left-side slot.
- Preserve the reader's stacked mobile layout, the catalog's Sun-above-copy layout, reduced-motion behavior, and project loading, paging, detail routing, JSON reading, and focus behavior.
- Keep resize behavior preserving normalized Journey stage progress as currently implemented; do not add dependencies or change project data.

## Review Focus

- A long final orbit project overlaps the orbit-to-catalog camera interval; its content requirement must satisfy the larger duration without adding a second `1.5 × innerHeight` floor.
- Zero-orbit and orbit layouts must both expose their camera interval and preserve the `.535/.83` direct catalog anchors.
- Short landscape must keep the subject-to-copy gap at least `max(24px, 3vw)` without horizontal overflow.
- Phone layouts remain stacked, retain safe gutters, and keep the Sun clear of the catalog heading.
- Direct project-detail hashes must still open the correct manifest-backed reader and focus the matching planet.
- The My Projects-to-Earth camera travel must not be bunched into a short root-scroll interval; preserve the fade/arrival/zoom phase order, add a brief Earth-arrival hold, and enlarge only the `.90 → .94` scroll span.

---

### Task 1: Give both camera handoffs more root-scroll distance

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interfaces:**
- `buildProjectLayout(projectIds)` returns `catalogCameraStart`, `.818` with orbit chapters and `.48` with none.
- `buildScrollMetrics(layout, viewportHeight, panelMetrics)` preserves existing panel-content demands, then guarantees both named camera intervals map to at least `1.5 × viewportHeight`.

- [ ] **Step 1: Add failing layout tests.** For project counts `0`, `1`, and `3` at viewport heights `390`, `768`, and `900`, assert catalog and return root-distance spans are each at least `1.5 × height`; assert the catalog anchor values and existing return boundaries.
- [ ] **Step 2: Add failing overlap test.** Compare the catalog-camera span with a panel-only layout for the final orbit interval and assert the composed span equals `max(panelOnlySpan, 1.5 × height)` within `1e-7`; also assert scroll/progress round trips at both endpoints.
- [ ] **Step 3: Run** `node --test tests/journey-v2/project-layout.test.mjs` and confirm the new assertions fail before implementation.
- [ ] **Step 4: Implement the named start and max-based top-up.** Compose the existing panel demands first, measure each interval with `scrollAtProgress`, and add only its remaining deficit. Keep existing progress boundaries and reverse mapping.
- [ ] **Step 5: Extend the browser timeline check** to assert `catalogCameraStart` is `.818` or `.48` for the respective project counts and that direct `#projects` still enters at `.83` or `.535`.
- [ ] **Step 6: Re-run** `node --test tests/journey-v2/project-layout.test.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs` against the running preview; both must pass.
- [ ] **Step 7: Commit only Task 1 source/tests** as `fix(journey): slow camera handoff scroll pacing`.

### Task 2: Match the reader and catalog composition

**Files:**
- Modify: `assets/journey-v2/project-pages.css`
- Modify: `assets/journey-v2/styles.css`
- Modify: `assets/journey-v2/scene.js`
- Test: `tests/journey-v2/project-reader-layout.browser.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interfaces:**
- Reader dialog split starts at `48vw`; its header/content/media cap at `900px`; the reader intro grid gap is `6vw` above the existing `760px` stacked breakpoint.
- Catalog split starts at `48vw`, including short landscape; phone layout remains one column below the Sun.
- Selected-planet framing uses an apparent radius equivalent to `1.10×` the current 25° framing and places its right limb near `42vw`; the existing scene and reader surfaces remain transparent/local-backed.
- Catalog Sun diameter targets `min(.33 × height, .55 × width)` with existing subject-center and separation behavior.

- [ ] **Step 1: Add failing browser assertions.** Cover `1440×900`, `1024×768`, `390×844`, and `844×390`. For split reader/catalog layouts assert the `48vw` left edge, `900px` cap, preserved right gutter, `max(24px,3vw)` subject gap, and no page-level horizontal overflow. For stacked layouts assert full-width safe gutters and vertical clearance.
- [ ] **Step 2: Add subject-size assertions.** Measure the focused planet's rendered sphere bounds excluding its halo, compare it with the prior 25° framing, and require a `1.08–1.12×` ratio where uncapped; assert its right limb stays near `42vw`. Measure the Sun surface independently of its glow and require the same ratio where uncapped, while checking card separation.
- [ ] **Step 3: Run** `node tests/journey-v2/project-reader-layout.browser.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs`; confirm the new composition/size assertions fail before implementation.
- [ ] **Step 4: Update only reader/catalog layout rules and the existing scene framing values.** Keep `max-width:760px` stacked overrides and right/safe-area gutters; retain the original Sun center and separate halo.
- [ ] **Step 5: Re-run** both focused browser checks and `node --test tests/journey-v2/project-layout.test.mjs`; all must pass, including JSON detail opening and catalog paging.
- [ ] **Step 6: Commit only Task 2 source/tests** as `fix(journey): widen reader and celestial split layouts`.

### Task 3: Make the content-resize browser fixture deterministic

**Files:**
- Modify: `tests/journey-v2/project-content-resize.browser.mjs`

**Interfaces:**
- The browser fixture contains eight projects and explicitly sets `orbitCount: 8`, matching the `Content_4` chapter it addresses. The repository's user setting remains untouched.

- [ ] **Step 1: Confirm the current test fails at its initial wait** because `Content_4` is not featured when the checked-in setting is `orbitCount: 1`.
- [ ] **Step 2: Add an explicit `assets/journey-v2/settings.json` route returning `{orbitCount:8}`** alongside the existing eight-project manifest route.
- [ ] **Step 3: Run** `node tests/journey-v2/project-content-resize.browser.mjs` against the preview and confirm both text-growth and video-metadata resize scenarios pass while preserving progress.
- [ ] **Step 4: Commit only the browser test** as `test(journey): pin orbit count in resize fixture`.

### Task 4: Keep narrow phone-landscape catalog stacked

**Finding:** Final review found that `@media(max-height:500px)` overrides the `max-width:760px` catalog layout. At a phone landscape viewport such as `667×375`, CSS places the catalog beside the Sun while `scene.js` also uses split framing because its `stacked` flag excludes short mobile heights.

**Files:**
- Modify: `assets/journey-v2/styles.css`, `assets/journey-v2/scene.js`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interface:**
- Widths `<=760px` retain a centered Sun above a full-width catalog regardless of viewport height; widths `>=761px` keep the existing left-Sun/right-catalog split, including short landscape.
- At `667×375`, measure the visible Sun sphere surface (excluding halo) at progress `.535`; keep its center at `(.5w,.24h)` and give it at least `max(24px,3vw)` clearance before `.project-index`. Preserve safe-area gutters and avoid horizontal overflow.
- At `667×375`, every card action and each enabled pager button can receive keyboard focus, intersects the viewport, remains inside a visible/non-inert catalog, and is reachable before `scene.projectLayout.returnStart`.

- [ ] **Step 1: Add `667×375`, `760×390`, and `761×390` browser cases.** Assert mobile stacked framing through width 760, split framing from 761 onward, Sun-to-catalog clearance, safe gutters, no overflow, and card/enabled-pager focus visibility before return.
- [ ] **Step 2: Correct the responsive boundaries** so the short-height split applies only above `760px`; use the mobile stacked scene framing for all `<=760px` widths.
- [ ] **Step 3: Run** `node tests/journey-v2/my-projects-stage.browser.mjs` and `node --test tests/journey-v2/project-layout.test.mjs` against the local preview.
- [ ] **Step 4: Review and commit only** `assets/journey-v2/styles.css`, `assets/journey-v2/scene.js`, and `tests/journey-v2/my-projects-stage.browser.mjs` as `fix(journey): keep phone landscape catalog stacked`.

### Task 5: Give the My Projects-to-Earth return more scroll distance

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interface:**
- Keep the catalog-camera interval at a minimum of `1.5 × viewportHeight`.
- Increase only the return interval `.90 → .94` to a minimum of `2.25 × viewportHeight`; preserve the `.90/.91/.922/.93/.94` phase boundaries and their visible order.
- Compose any content-duration demand first; the return distance is `max(existingDistance, 2.25 × viewportHeight)`, never the sum of two floors.

- [ ] **Step 1: Add failing layout assertions** for return spans at project counts `0`, `1`, and `3`, with heights `390`, `768`, and `900`; retain the catalog `1.5×` assertions, verify a below-demand catalog interval remains exactly `1.5×`, and round-trip every phase boundary.
- [ ] **Step 2: Add a return-overlap test** that checks a content demand below the floor is topped up to exactly `2.25×` and a larger demand remains larger without additive top-up.
- [ ] **Step 3: Implement separate named floors** for the catalog and return intervals in `buildScrollMetrics`, preserving max-based panel composition and all normalized phase values.
- [ ] **Step 4: Extend the browser timeline check** to confirm the existing `.90 → .91 → .922 → .93 → .94` fade, camera travel, Earth arrival, zoom, and Contact/city transitions remain in order.
- [ ] **Step 5: Run** `node --test tests/journey-v2/project-layout.test.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs`; verify 2.25× return distance and the unchanged 1.5× catalog interval.
- [ ] **Step 6: Commit only the three listed source/test files** as `fix(journey): lengthen return to earth scroll`.

### Task 6: Make the My Projects-to-Earth return more cinematic

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Modify: `assets/journey-v2/scene.js`
- Modify: `assets/journey-v2/app.js`
- Modify: `assets/journey-v2/styles.css`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interface and choreography:**
- Catalog camera interval remains at least `1.5 × viewportHeight`; return `.90 → .94` becomes at least `4.5 × viewportHeight`, max-composed with any content demand.
- Add `earthZoomStart = .926`. Preserve `.90` return start, `.91` catalog fade end, `.922` Earth arrival, `.93` zoom end, and `.94` Contact/city boundary.
- The camera holds on the arrived Earth pose from `.922` through `.926`, then performs the existing zoom from `.926` to `.93`. At the minimum return floor, the Earth hold and zoom each receive `.45 × viewportHeight`; fade remains first and Contact/city remains last.
- Keep reduced-motion settling, project data, routes, content, and resize progress behavior unchanged.

- [ ] **Step 1: Add failing layout tests** for catalog `1.5×` and return `4.5×` floors across counts `0/1/3` and viewport heights `390/768/900`; test return content demand below and above the floor as `max(content, floor)`, include `.926` in phase round trips, and assert the floor-bound `.922–.926` hold and `.926–.93` zoom each receive `.45 × height`.
- [ ] **Step 2: Add failing camera/browser assertions** for a static Earth-arrival pose at `.922/.924/.925`, zoom beginning after `.926`, zoom midpoint at `.928`, completion at `.93`, and unchanged Contact/city at `.94` in both scroll directions.
- [ ] **Step 3: Implement the 4.5× return floor and explicit Earth-arrival hold** without changing other intervals or transition ordering.
- [ ] **Step 4: Run** `node --test tests/journey-v2/project-layout.test.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs`; verify max composition, full cinematic sequence, reduced motion, and responsive cases.
- [ ] **Step 5: Commit only the four listed source/test files** as `fix(journey): add a cinematic earth return`.

### Task 7: Double the Earth return pacing and synchronize the cloud veil

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Modify: `assets/journey-v2/scene.js`
- Modify: `assets/journey-v2/app.js`
- Modify: `assets/journey-v2/styles.css`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interface and choreography:**
- Interpret “100% slower” as twice the current minimum return scroll distance: raise only `.90 → .94` from `4.5 ×` to `9 × viewportHeight`, still max-composed after content demand. Keep catalog at `1.5 ×`.
- Preserve `.90/.91/.922/.926/.93/.94`. At a floor-binding return, the `.922–.926` Earth hold and `.926–.93` zoom each receive `.9 × viewportHeight` of scroll distance.
- Drive the cloud veil reveal with the same `.926 → .93` smooth progress as the Earth zoom. Keep it fully covered through `.94`, then fade it out over the existing `.94 → .976` city reveal. This corrects the current `.90 → .94` reveal, which starts during the catalog fade/approach and is only about 84% covered at the zoom endpoint.
- Preserve camera easing, Contact/city timing, reverse scrubbing, reduced motion, resize progress, focus, content, and project/JSON behavior.

- [ ] **Step 1: Add failing unit assertions** for catalog `1.5×`, return `9×`, max composition, `.9 × height` hold/zoom physical spans, and all phase round trips for project counts `0/1/3` at heights `390/768/900`.
- [ ] **Step 2: Add failing browser assertions** proving cloud cover is absent through Earth arrival, follows the zoom at `.928`, reaches full cover at `.93`, stays covered through `.94`, fades by `.976`, and reverses with scroll. Assert the Earth camera/zoom and Contact/city order remain unchanged.
- [ ] **Step 3: Implement the `9×` return floor and key cloud cover to `earthZoomStart → earthZoomEnd`; do not alter scene art or other phase endpoints.**
- [ ] **Step 4: Run** `node --test tests/journey-v2/project-layout.test.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs`; verify floor/max composition, cloud/zoom synchronization, reverse scroll, reduced motion, and responsive cases.
- [ ] **Step 5: Commit only the four listed source/test files** as `fix(journey): sync clouds with earth zoom`.

### Task 8: Synchronize the backdrop color with the cloud transition

**Files:**
- Modify: `assets/journey-v2/scene.js`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Interface and choreography:**
- The current background color interpolates from space to city over `.90–.94`, while the synced cloud reveal runs `.926–.93`. This starts the city color too early and leaves it incomplete when the cloud veil reaches full cover.
- Drive a shared `cloudReveal = smooth(earthZoomStart, earthZoomEnd, p)` value through both the background color blend and cloud cover. The space color holds through `.926`, color blends during `.926–.93`, and the city color is held from `.93` through the `.94–.976` cloud fade.
- Keep distant-star fade on its existing `.90–.94` `cityBlend` timing; do not change it as a side effect of syncing background color.
- Preserve the existing space/city colors, 9× return, cloud cover timings, camera path, Contact/city boundary, reduced-motion progress mapping, and all project/JSON behavior.

- [ ] **Step 1: Add failing browser assertions** for the exact dark background through `.926`, an intermediate background blend at `.928`, full city background at `.93`, and the retained city color through `.976` while clouds clear. Check reverse scrub, reduced motion, resize preservation, and the unchanged distant-star fade.
- [ ] **Step 2: Implement a shared Earth-zoom progress value** for backdrop color and cloud reveal, keeping the city color fixed after `.93` while only the cloud cover fades; retain the current distant-star timing independently.
- [ ] **Step 3: Run** `node tests/journey-v2/my-projects-stage.browser.mjs` at desktop and mobile sizes; verify cloud and backdrop checkpoints remain aligned and Contact remains readable.
- [ ] **Step 4: Commit only `assets/journey-v2/scene.js` and `tests/journey-v2/my-projects-stage.browser.mjs`** as `fix(journey): sync backdrop with cloud reveal`.

### Task 9: Move the cloud and color transitions earlier

**Files:**
- Modify: `assets/journey-v2/project-layout.js`
- Modify: `assets/journey-v2/scene.js`
- Modify: `assets/journey-v2/app.js`
- Modify: `assets/journey-v2/styles.css`
- Test: `tests/journey-v2/project-layout.test.mjs`
- Test: `tests/journey-v2/my-projects-stage.browser.mjs`

**Planner interpretation of “50%/100% earlier”:** shift each existing `.926–.93` transition window left by one-half or one full zoom-window duration, respectively, without changing its duration.

**Interface and choreography:**
- Earth camera zoom remains `.926–.93`.
- Move cloud reveal 50% earlier to `.924–.928`; keep full cover through `.94` and retain the `.94–.976` fade out.
- Move background color blend 100% earlier to `.922–.926`; keep the completed city color while the cloud veil remains and clears.
- When the veil completes at `.928`, switch the return message and fixed journey chrome to the existing dark city ink through `.94`, so foreground text remains readable against the pale backdrop. Do not change transition timing or palette endpoints.
- Re-review follow-up: the transparent masthead and focus ring are also over the pale city backdrop during `.928–.94`. Use dark city ink for the masthead and its focus outline in that band; keep the opaque More menu's light ink/focus. Set the identity caption and footer coordinate line to full opacity with an ink that remains readable over the shaded city surface; retain the coordinate line's existing hidden state at widths up to `1100px` and reuse its readable Contact color after `.94`. Do not shift phase boundaries.
- Preserve star fade `.90–.94`, the 9× return floor, 1.5× catalog floor, all camera endpoints, Contact/city timing, and reduced-motion mapping.

- [ ] **Step 1: Add failing unit/browser checks** for explicit cloud phase values, color endpoints/midpoint, cloud amount at `.922/.924/.926/.928/.93`, readable return text, transparent masthead/identity caption and keyboard focus at `.928`, preserved dark-menu ink/focus, readable footer coordinate line at `.928/.94`, actual root-scroll boundary handling at `.928/.94` across desktop/mobile and reverse, late cloud-out, reduced motion/runtime toggle, resize at `.926` (half cover), and unchanged distant-star fade.
- [ ] **Step 2: Implement the shifted cloud reveal window and earlier background color window** without changing camera zoom or later cloud fade; normalize scroll-derived phase boundaries so the temporary return ink hands off exactly at `.94`; add tested city-surface contrast refinements without changing the opaque menu or responsive coordinate visibility.
- [ ] **Step 3: Run** `node --test tests/journey-v2/project-layout.test.mjs` and `node tests/journey-v2/my-projects-stage.browser.mjs`; visually review the overlaps at desktop/mobile sizes.
- [ ] **Step 4: Commit only the six listed source/test files** as `fix(journey): move cloud and color transitions earlier`.
- [ ] **Step 5: After final review, commit the masthead/caption/focus/footer contrast follow-up** with only `assets/journey-v2/styles.css` and `tests/journey-v2/my-projects-stage.browser.mjs` from the follow-up scope.

### Task 11 follow-up: Make the earlier voxel city visible

**Files:** `assets/journey-v2/scene.js` and focused unit/browser coverage in `tests/journey-v2/project-layout.test.mjs` and `tests/journey-v2/my-projects-stage.browser.mjs`; retain the existing uncommitted Task 11 fade/layout changes. Update visual guidance and review evidence under `.superpowers/sdd/2026-10-25-journey-handoff-composition/`.

- Preserve the selected cloud-out `.926–.962`, opaque zoom through `.93`, inclusive city gate `.926`, and `.94` Contact/Earth/ink/star boundary. Keep the entire camera path, city art, layout, and palette fixed unless a measured contrast issue requires a palette-preserving text/backing adjustment.
- Reshape only cloud cover: let `S(a,b,p)=smoothstep(a,b,p)` and `C(p)=1` through `.93`; `C(p)=1−.5*S(.93,.938,p)` from `.93` to `.938`; `C(p)=.5*(1−S(.938,.962,p))` from `.938` to `.962`; `C(p)=0` after `.962`. Multiply by the existing `.922–.926` cloud-reveal factor. This keeps `C(.93)=1`, reaches `C(.938)=.5`, gives `C(.94)≈.490`, and clears at `.962`, with continuous zero-slope joins.
- The feasibility probe showed recognizable city geometry at the unchanged `.938` camera pose when the cloud pass was disabled, and at sampled `uCover=.5` in `1440×900`, `390×844`, and `844×390`. Current `uCover≈.7407` hides it. Main return and Contact text stayed readable at `.5`, while pale secondary text looked faint. Treat `.5` as a measured sufficient sample, not a proven exact threshold.
- Capture actual frames at `.93/.934/.938/.94/.944/.962` in those viewports, including forward/reverse checks. Verify recognizable city pixels at `.938`, progressive reveal afterward, full zoom masking at `.93`, clear city by `.962`, and no Earth-to-city flash. Check computed contrast and visible keyboard focus for Contact, fixed chrome, captions, and pale secondary text; apply the smallest palette-preserving backing/text adjustment only if needed. Retain timing, resize, and reduced-motion assertions; add cover-profile regression values and actual-frame evidence.
- Debater reviews this revised acceptance and Designer updates the existing Task 11 guidance before Implementor changes product code. Reviewer, Tester, security-reviewer, Linter, and commit-message then complete the shared workflow.

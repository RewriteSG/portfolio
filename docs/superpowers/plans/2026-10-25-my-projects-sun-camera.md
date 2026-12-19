# My Projects Sun Camera and Shader

## Spec
- `WORKFLOW_STATE.md`, sections `Planner Scope — Sun treatment and My Projects camera`, `Debater Handoff — Sun treatment and My Projects camera`, and `Designer Guidance — Sun treatment and My Projects camera`.
- This follow-up supersedes the earlier Sun size/palette values in the October 24 Journey design: the Sun is yellow at its ordinary scale and gets a separate My Projects close-up.

## Global Constraints
- Keep the existing Journey scroll, timeline intervals (`.565–.83` orbit chapters, `.83–.90` My Projects, or `.535–.90` My Projects with no orbit, `.90–.94` return), project manifest loader, project page controls, JSON reader, project history/focus semantics, and WebGL fallback.
- Do not move or scale the solar group to make the close-up; it also anchors Earth and project markers. Reframe the camera, and preserve project-focused camera behavior.
- Keep existing yellow/amber scene style, responsive content, shader time freeze under reduced motion, and the current Sun return fade. Add no runtime dependencies.
- Treat the Sun as circular. The 50vw target is the left-side composition slot; cap the visible disk at `min(30vh, 50vw)`, center it near x=`25vw`, and leave the catalog column at its existing approximately 51vw boundary.
- Red-orange accents target no more than about 4% of visible Sun-disk pixels, excluding halo; retain margin below that cap for antialiasing. Red is absent/negligible before the close-up reveal.
- Preserve the orbit overview until the final orbit chapter is exiting. Reach the close composition by `projectsStageStart` (`.83`, or `.535` when orbit is empty), hold through `.899`, and use the unchanged `.90–.94` return. Direct `#projects` navigation must show the composed close-up immediately at the stage entry.
- Keep camera and shader reveal independent of catalog page, content remeasurement, project selection, or reader open state. Keep short-landscape scene/catalog split and portrait stacked layout.

## Task 1: Frame and shade the Sun in My Projects
1. Update `assets/journey-v2/scene.js` to retain a bright yellow-gold base Sun and reveal subtle, mostly yellow/amber animated molten detail as the stage camera zooms toward it. Restrict red-orange to narrow accents under the specified disk-pixel coverage target. Keep shader `uTime` frozen for reduced motion while stage-derived reveal remains correct.
2. Add a camera transition from the orbit overview to a left-side Sun / right-side catalog shot, sized from the actual Sun geometry and viewport. Preserve the orbital view through the project-chapter run; settle the camera and shader reveal by the catalog entry and hold them until the return fade. Preserve project focus transitions and stage-local camera stability.
3. Keep the Sun round and place it within the 50vw left subject slot with a maximum disk diameter of `min(30vh, 50vw)`. For portrait, center a smaller Sun above the catalog; for short landscape (height <= 500px), use a compact left-Sun/right-catalog split, with reduced card media height and no horizontal overflow.
4. Update `assets/journey-v2/styles.css` only as needed for the short-landscape split; do not change project loading, card data, pagination, detail reader, or route code.
5. Extend `tests/journey-v2/my-projects-stage.browser.mjs` to assert orbit-overview preservation, projected Sun position/diameter and shader reveal at catalog entry and `.899`, no-orbit direct-entry composition, stable framing on pagination/remeasurement, mobile/short-landscape fit, reduced-motion freeze, and unchanged return fade. Tests should exercise real browser projection/state rather than asserting implementation source text.
6. Run focused/full relevant tests, syntax checks, and whitespace check. Report exact commands/results in the implementation report and shared workflow record.

## Acceptance Criteria
- Ordinary-scale Sun renders bright yellow-gold with no noticeable lava/red detail.
- Lava detail becomes visibly stronger only as the camera transitions into the My Projects Sun close-up; the catalog-stage Sun remains mostly yellow/amber, with red-orange under the ~4% disk-pixel cap.
- In wide desktop framing, the circular Sun center is near x=`25vw`, its diameter is at most `min(30vh, 50vw)`, and the existing title/grid/pager remain in the right column. The final shot is settled for `#projects` at `.83` (or `.535` with zero orbit), and stays fixed through `.899` and page changes.
- Orbit chapters remain usable until their existing end. No-orbit mode still enters the close-up catalog composition.
- Portrait and <=500px short-landscape layouts stay readable, unclipped, and without horizontal overflow.
- Reduced motion freezes shader time; the existing `.90–.94` Sun/catalog fade and project detail reader behavior remain intact.

## Review and Verification
- Task reviewer checks this task's spec compliance and code quality against this brief and implementation report.
- Dedicated Tester runs the named Journey V2 tests and reports exact results; Security Reviewer checks the changed source; Linter checks formatting/syntax/whitespace; Commit-message proposes a scoped message.

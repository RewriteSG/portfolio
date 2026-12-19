# Workflow State

## Planner
- Request: create a single-scroll portfolio for a backend/full-stack programmer, game developer, and graphics/shader enthusiast; explore five separate visual mockups.
- Clarification: user chose separate mockups, not selectable themes in one site.
- Acceptance: present five distinct visual directions for review before selecting one for implementation.
- Assumption: use descriptive placeholder project names until the user supplies real portfolio content.
- Blocker/tooling: workspace was empty; no Serena or Context7 MCP tools are available in this session. `.codex/agents/designer.md` was not present.

## Designer
- Applied `frontend-design` guidance. Planned five directions: Shader Lab, Engineering Notebook, Game-world Field Notes, Computational Art Studio, and Systems Atlas.
- First comparison screen will show three directions, then a second screen will show the other two.
- User selected `Game-world Field Notes` from the first three. Recorded from browser interaction events.
- Second screen shows Computational Art Studio and Systems Atlas for comparison.
- Browser events show the user also favorited Systems Atlas, then said they like the Game-world Field Notes feel and Systems Atlas.
- Created a combined visual exploration: game-world landscape hero followed by connected project atlas.
- User asked for a stronger blend. Added two variants: atlas as a game map, and a game world drawn as a systems topology.
- User rejected static-looking environments and asked for more designs. Direction: immersive, responsive environment rather than an image backdrop.
- Created three interactive sketches with live WebGL mesh/terrain, pointer rotation, morph controls and clickable project nodes.
- Browser preview confirmed the 3D mesh/terrain renders in the scenes; the mockups are responsive and use no external graphics library.
- User chose Playable Systems Map and reported mesh flicker. Version 4 removed the overlapping wire pass, but the user still saw flicker.
- Found a second renderer bug: all vertices had constant clip-space depth, so the depth buffer could not resolve front and back faces.
- Version 5's perspective depth pass still did not render reliably in the user's browser. Browser diagnostics showed valid WebGL draw calls but did not establish a stable visible mesh.
- Version 7 replaces depth-buffer ordering with a painter-sorted triangle pass for this convex mockup mesh, while keeping the custom mesh slot planned for the final site. Reopened the preview and exercised its morph control; the mesh remained visually steady in this browser check. This is a prototype check, not yet confirmation from the user's device.
- User observed that the mesh was visually behind the map pattern and the morph was not clear. Version 8 raised the canvas above the pattern and changed the form interpolation from normalized points (which kept a sphere-like silhouette) to sphere-to-cube radial morphing. Version 9 added front-facing wire edges with a small surface offset; browser preview confirms visible mesh lines above the pattern and a visible sphere-to-cube morph when activated.
- User chose Playable Systems Map, asked to solve flicker and continue forward, and wants to supply the mesh asset later. Drafted `docs/superpowers/specs/2026-10-22-playable-systems-map-design.md`; mesh format intentionally deferred until asset is supplied.
- Builder-check found the spec ready for approval and recommended keeping the displayed name explicitly provisional and deferring morph technique until the supplied mesh topology is known. Both are recorded in the design spec. User replied “alright” and gave targeted visual feedback; treating this as approval to continue with the selected design. Next: write an implementation plan, then build the single-page site while preserving the replaceable mesh seam.
- Corrected the latest prototype: canvas now layers above the map pattern; sphere-to-cube interpolation has a clear silhouette change; front-facing wire lines make the mesh legible. Browser visual check confirms the result and morph state; waiting for user confirmation on their screen.

## Planner
- Implementation plan saved at `docs/superpowers/plans/2026-10-22-playable-systems-map.md`.
- Plan targets a dependency-free HTML/CSS/JS/WebGL site; repository has no existing application scaffold. Serena and Context7 tools are unavailable, and no third-party library behavior is needed for the native API plan.
- Verification is manual browser inspection only, following the instruction not to add/run tests unless asked.
- Handoff: user selected subagent-driven implementation; Tasks 1–4 are complete and reviewed on the isolated branch.

## Open Questions
- Real name, bio, links, and project details are still placeholders until supplied.
- The user's future mesh asset is not supplied yet; its file format and morph strategy remain intentionally undecided.

## Designer — Task 1 implementation guidance
- Scope: semantic static shell only; approved Playable Systems Map design and existing plan govern this pass.
- Palette: ink `#10191b`, deep teal `#182629`, muted map `#355154`, parchment `#eee8d8`, warm beacon `#e7bb7b`, cool beacon `#9fc6c1`.
- Type/layout: Georgia display headings with Segoe UI body; left-aligned opening beside the scene, three station routes, long horizontal project entries, single column below 760px.
- States: clear keyboard focus; native station forms navigate to project articles before JavaScript exists; disabled mesh controls explain the pending renderer; reduced motion removes smooth scrolling/transitions.
- Tooling: Serena and Context7 unavailable; no third-party dependencies. `.codex/agents/designer.md` absent at target repository and original workspace; applied `frontend-design` skill directly.
- Ruling: use explicit “Your name / replace me” identity and project samples; no assumed biography. Scene positions are world coordinates within the planned placeholder scene.
- Handoff: implement `index.html`, `src/styles.css`, and `src/content.js` only; renderer and bootstrap remain Tasks 2/3.

## Implementor — Task 1
- Created `index.html`, `src/styles.css`, `src/content.js`: semantic opening/work/field-notes/about regions, static text articles, station buttons, map styling, focus outlines, reduced-motion styles, and conspicuous editable identity/project/contact placeholders.
- Data contract: exports `profile`, `projects`, `capabilities`; project IDs `systems-project`, `game-project`, `graphics-project`; world positions `[-2.4, 0.5, 0.6]`, `[2.2, 0.7, -0.5]`, `[0.7, -1.6, 1.2]`.
- Native station GET forms navigate to matching article fragments and focus the article without JavaScript. Task 3 should intercept/prevent default only after successful scene initialization, preserving native fallback when JS/WebGL is unavailable.
- Scene hooks: `#scene-canvas`, `#morph-toggle`, `#motion-toggle`, `.station[data-project-id]`, `#project-list`, `#capability-list`. Task 3 must enable controls and replace/hide `.scene-placeholder` and pending scene copy when the renderer is ready.
- Manual check: `python -m http.server 5173` failed because Windows python alias is unavailable; `py -m http.server 5173` succeeded (server session 95043). Opened `http://localhost:5173/` in local browser.
- Visual inspection at 1280×720 and 375×812: opening, project entries, capabilities, about/contact readable; no horizontal overflow (document widths 1265 and 360 respectively, excluding scrollbar). Phone scene station/placeholder collision corrected with stacked station routes.
- Manual interactions: clicked desktop Systems station; Enter on phone Game station navigated to/focused matching article with visible outline. Field notes and About & contact navigation reached matching sections. Restored viewport after inspection.
- Self-review: only Task 1 files and handoff changed; placeholder link URLs remain `#`; no imported dependencies, renderer, or bootstrap added. Automated tests not added or run per task instruction.
- Awaiting Tasks 2/3: live mesh, morph, motion/pause, active markers, scroll scene synchronization, and runtime WebGL fallback. These behaviors are not claimed as verified.
- Handoff: controller to review this shell, then implement the renderer/adapter and connect content. No new blocking questions.

## Implementor — Task 2
- Created `src/mesh-adapter.js`: cube-face procedural sphere/cube placeholder, clamped continuous `morphTo(amount)`, triangle indices, conservative bounds. Its topology and interpolation stay internal; future assets need no format or vertex correspondence with the placeholder.
- Created `src/scene.js`: native WebGL perspective/depth testing and back-face culling; a single triangle draw shades the fill and barycentric mesh edges together, avoiding coplanar wire passes. Station links/markers share the depth buffer; pointer picking excludes mesh-occluded stations.
- API: `createSystemsMapScene(canvas, { stations, onStationSelect, mesh? })` exposes `selectStation`, `setMorphAmount`, `setScrollProgress`, `setMotionPaused`, `setReducedMotion`, `destroy`. Optional `mesh` follows the adapter interface, with coordinates authored in scene units and outward triangle winding.
- Motion/input: pointer capture, bounded pitch, horizontal touch rotation with `touch-action: pan-y`; native vertical scroll retained. Ambient scheduling stops while paused/reduced, offscreen, document-hidden, context-lost, or destroyed. Explicit morph animates while paused and snaps under reduced motion. Initial reduced-motion media preference is respected; Task 3 owns preference-change wiring.
- Manual checks: existing `py -m http.server 5173` server reused; temporary `task-2-preview.html` opened at `http://localhost:5173/task-2-preview.html`. Visually confirmed steady sphere and cube silhouettes/front edges, halfway morph with range value `0.5`, mouse drag rotation, selection highlight, direct marker callback (`systems-project`), scroll progress endpoints, paused still state, reduced-motion explicit morph/region changes, canvas resizing at 375×812, and destroy invocation. Browser console warning/error inspection returned `[]`. Temporary preview removed before commit.
- Verification limits: no automated tests added or run. Actual touch hardware, hidden-tab GPU profiling, WebGL context-loss injection, extension-absent rendering, and final shell integration remain unchecked. Phone-width preview confirmed canvas resizing, not final station-label layout.
- Self-review: checked face winding, perspective clip depth, shared fill/edge fragments, numeric clamps, pointer cancellation/capture release, event/observer/resource teardown, and native fallback separation. Serena and Context7 unavailable; no external library used.
- Handoff to Task 3: import renderer and enable page controls only after successful initialization; retain native station-form fragments on failure. Own pressed states/descriptive labels, keyboard forms, active articles, scroll updates, and media-query changes. Listen on canvas for `sceneunavailable` (detail `context-lost`) to restore fallback and destroy the unusable scene. Recheck narrow scene layout because the existing stacked station routes occupy the lower half of the canvas; adjust shell layout in its authorized integration task if they obscure the mesh.

### Task 2 review fix — picking culling parity
- Changed `src/scene.js`: explicitly set rendering front faces to `gl.CCW`; station occlusion now skips positive/near-zero screen-space signed triangle area, matching back-face culling after projection flips y into DOM coordinates. Open-mesh back faces can no longer hide station click targets.
- Static verification: traced the projected-area denominator against the render winding. CCW NDC points `(-1,-1), (1,-1), (0,1)` map to DOM points `(-1,1), (1,1), (0,-1)` with denominator `-4` and remain eligible; reversed winding gives `+4` and is skipped. Degenerate triangles remain skipped. No automated tests added/run; no new browser claim for this scoped arithmetic fix.
- Handoff: controller to re-review culling parity; all Task 3 integration notes above remain applicable.
- Follow-up manual preview attempt: recreated a minimal reduced-motion scene with a visible front marker, but the previous browser binding reported unavailable and `cua.listBrowsers()` returned `[]`; no post-fix visual result is claimed. Temporary preview removed. Controller should recheck visible-marker picking when a browser is available.

## Implementor — Task 3
- Created `src/main.js`; connected its module from `index.html`. Hydrates profile/project/capability text in the existing semantic shell with `textContent`/DOM nodes, preserving sample labels, article structure, and placeholder URL notes.
- Successful scene initialization enables morph/pause controls, hides the pending scene message, and connects scene picks plus native station-form submission to one active station, `aria-pressed`, article `aria-current`, focused detail, and fragment history. Scroll-driven selection never changes focus or scroll position.
- Scroll/resize events schedule one animation-frame update with clamped page progress. Reduced-motion initial/change preferences reach the renderer; the motion control describes the effective still state and respects the system preference.
- Failure/context-loss calls a shared cleanup path: cancels pending scroll animation, removes page/form/media listeners, destroys the scene, hides canvas/scene-only controls, restores native fragment forms, and exposes concise text-navigation status. Non-persisted page exit disposes resources; browser back/forward cache retains its frozen live page.
- Narrow-screen ruling: existing stacked station routes occupied the lower half of the 330px canvas. `src/styles.css` now reserves 240px for the live canvas above stacked stations in a 430px stage, avoiding the known obstruction while retaining the existing visual system.
- Tooling: Serena and Context7 unavailable. No external libraries added. No automated tests added/run per task instruction.
- Manual browser attempt: `py -m http.server 5174` unavailable in this agent environment; bundled Python `C:\Users\Hazwan\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe -m http.server 5174` started (session 7379). Browser inventory contained IAB. Visible-tab creation rejected subagent visibility; hidden-tab opening initially showed only the static shell, and refresh then failed with `ERR_EMPTY_RESPONSE` and a blocked generated error page. A fresh-tab attempt also rejected subagent visibility. No successful integrated interaction or desktop/phone visual verification is claimed.
- Self-review: traced initialization ordering (forms intercepted only after a scene exists), rendering methods, active state, bounded progress, native scroll/focus separation, reduced-motion precedence, context-loss teardown, and content safety. Reviewed scope; renderer/adapter/content unchanged; pre-existing untracked `docs/` not staged.
- Handoff: controller should manually inspect `http://localhost:5174/` from the main browser at desktop/phone widths: morph, rotation/picks, keyboard stations, scroll selection, pause/preference changes, and WebGL/context-loss fallback. Actual touch hardware and runtime fallback remain unverified here. Task 4 documentation remains next.

### Task 3 review fix — preserve station selection on tall screens
- Changed `src/main.js`: active scroll region now follows the last article whose top reaches its computed `scroll-margin-top` (plus 1px rounding allowance), matching explicit station/fragment navigation. Removed viewport-proportional reading line and article-bottom selection.
- Static reasoning: explicit station navigation aligns the chosen article at 28px; its own anchor line is 29px. A later article cannot take over until its top also reaches 29px, regardless of viewport height or preceding article length. All marker/pressed/current changes continue through `selectStation`; natural scrolling remains native and does not change focus/history.
- Verification: read the scoped diff and traced tall-screen/short-card and natural next-section cases manually in code. No automated tests added/run. No new browser claim; prior subagent browser access failure remains, and controller owns final manual integration verification.
- Handoff: controller can recheck a station selection on a tall viewport and then scroll until the following article reaches the top navigation alignment.

### Task 3 review fix — retain selection during station navigation
- Changed `src/main.js`: explicit station navigation temporarily suspends article-driven selection while continuing to send scene scroll progress. Document `scrollend` resumes normal article tracking; a 180ms timer rearmed by each scroll supplies fallback for browsers without `scrollend`, immediate reduced-motion navigation, and no-op navigation.
- Teardown clears the navigation timer/state and removes the `scrollend` listener with the existing event cleanup. Scroll events remain passive and no native input is blocked.
- Static reasoning: a Game choice immediately updates marker/pressed/current; intermediate Systems scroll positions cannot overwrite it. Once scrolling stops, the anchor-aligned tracking from the prior fix resumes. Repeated station choices replace the pending timer; context loss clears it before restoring native forms.
- Verification: manually reviewed the scoped diff and traced smooth, immediate, no-op, repeated-choice, unsupported-scrollend, and disposal paths in code. No automated tests added/run. No new browser outcome claimed because this subagent previously lacked working local-browser access; controller retains final manual verification.

## Implementor — Task 4
- Created `README.md`: local static serving command/URL and Windows launcher alternative; editable sample profile/project/capability/contact content; HTML fallback and ID alignment; scene controls/API; future mesh adapter contract and injection seam.
- Documented limits: existing HTML articles must accompany content changes; bounds do not auto-frame the renderer; mesh loading, asset format, and morph strategy remain deferred until the supplied asset is inspected. No topology correspondence with the placeholder is assumed.
- Verification: read `src/content.js`, `src/main.js`, `src/scene.js`, and `src/mesh-adapter.js` against the documentation. Documentation-only change; no automated tests added/run and no new browser outcome claimed.
- Tooling: Serena and Context7 remain unavailable; no external library behavior is involved. Worked only in the isolated C worktree; per-command Git safe.directory handles its ownership mismatch without global changes.
- Handoff: controller to review README accuracy and complete the final manual integration checks recorded under Task 3. No new open questions.

### Task 3 final review fix — preserve bottom-clamped explicit selection
- Changed `src/main.js`: when explicit navigation settles with its article still below its computed anchor, save the settled document scroll position and retain the explicit marker/pressed/current selection. Resume article tracking only after the document scroll position actually changes. Aligned articles resume tracking immediately.
- Repeated explicit choices reset the saved position; disposal clears it with navigation timer/state. Both `scrollend` and the existing inactivity fallback use the same settlement logic, covering smooth, reduced-motion/instant, and no-op bottom-clamped navigation without blocking native scroll.
- Verification: manual code/diff reasoning only. Graphics top=300px, anchor=29px at bottom saves scrollY; the settlement frame/resize at the same scrollY cannot select an earlier article. A later native scroll changes scrollY, clears the hold, and restores anchor tracking. An aligned top=28px saves no hold. No automated tests added/run and no new browser result claimed; controller retains manual verification.

## Final controller verification
- Branch `codex/playable-systems-map`; final implementation at `2e47bef`.
- Browser preview confirmed the live WebGL mesh layers in front of the map grid and the sphere/cube morph visibly changes silhouette.
- Manual interaction confirmed station selection updates the fragment, active station and focus; pause/resume updates its accessible label; Space activates the morph toggle.
- Final whole-branch review's tall-viewport finding was fixed in `2e47bef` and scoped re-review passed. Task-level reviews for Tasks 1–4 passed.
- Automated tests were not added or run per instruction. Full mobile/touch, reduced-motion preference-change, context-loss fallback, and extreme tall-viewport behavior were not exercised in-browser; code paths were reviewed.
- Handoff: provide the real portfolio details and mesh asset when ready; edit the documented adapter/content seams.

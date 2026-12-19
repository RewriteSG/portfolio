# Journey Orbit and My Projects Stage

## Goal

Extend Journey V2 with a configurable featured orbit and a distinct project-catalog stage after the orbit. Keep the existing manifest-driven project loading and JSON project-detail reader. Fix the scene-opacity behavior when a visitor clicks content and then continues scrolling, and keep project details visually connected to the 3D scene.

## Decisions

- Keep `projects.json` as the generated project manifest. Add a separate, owner-edited `assets/journey-v2/settings.json` containing only the orbit-count setting so the GitHub manifest workflow cannot overwrite it:

  ```json
  {
    "orbitCount": 1
  }
  ```

- Treat `orbitCount` as a safe integer from `0` through the number of valid projects in the normalized manifest. `0` is a valid empty orbit; negative, fractional, non-numeric, missing, unsafe, or greater-than-available values are configuration errors. The current manifest has one valid project, so the initial value is `1`. If the manifest later shrinks below the configured count, startup validation fails before the page appears.
- The first `orbitCount` projects in the existing manifest order are the featured orbit chapters/controls only. The My Projects stage independently paginates the complete normalized manifest in the same order, and the JSON detail reader and its previous/next navigation retain every valid project. Use a fixed page size of four cards so the page indicator remains stable across responsive layouts. With projects available, a “Previous” / `01 / N` / “Next” pager changes the grid in place; do not add a View All expansion. With an empty manifest, show the existing empty-project state and omit pagination. With `orbitCount: 0` but available projects, the orbit has no controls while the catalog still shows its first page.
- Keep scene rendering bounded for large manifests: use the existing maximum of 32 passive markers and the existing compact/scrollable accessible orbit-control list when the featured count exceeds that rendering bound. Every featured project remains selectable, and every project remains reachable in the paginated catalog and full-manifest reader.
- Put a startup gate in the initial HTML so it is present on first paint. The boot sequence awaits settings and the normalized project manifest, validates their relationship, and only then exposes the Journey, renders project controls, or constructs the 3D scene. Invalid or out-of-range configuration replaces the gate with a blocking, readable error that names `assets/journey-v2/settings.json`, shows the configured value and valid range, and asks the owner to correct it and reload. Do not initialize the scene, render partial project controls, or expose the portfolio behind this error. A failed settings/manifest fetch gets a clear startup error with retry, rather than a partially initialized journey. If JavaScript is disabled, a `<noscript>` style exposes the existing static About and Contact content and hides the startup gate; project loading and the JSON detail reader remain JavaScript-dependent as they are today. WebGL failure continues to use the existing full reading fallback.
- Insert the new My Projects stage after the last featured orbit chapter and before “Back to earth”; move the `#projects` navigation anchor to this stage and remove any duplicate anchor semantics from the pre-orbit intro. Keep the stage in Journey document/DOM order. Preserve the current `.565–.83` chapter interval when orbit projects exist, place the stage at `.83–.90`, move “Back to earth” to `.90–.94`, and keep Contact at `.94–1`. With zero orbit chapters, begin the My Projects stage after the solar intro instead of leaving an empty chapter interval. Use the existing main Journey scroll as the only vertical reading surface; pager changes keep the visitor in this stage and content/media remeasurement preserves normalized progress.
- Size the projected Sun to roughly `40vw × 50vh`, centered within the left column (about x=5–45vw, y=25–75svh); keep the full solar composition framed and bright throughout the My Projects stage. Fade/scale it only during the return-to-Earth transition. Replace its flat fill with a warm, slowly moving procedural lava shader on the existing sphere/material/renderer; shader opacity follows the solar fade and the phase stays static under reduced motion. Right-column hierarchy: “My projects,” a grid page of up to four cards with thumbnail, title, concise summary and detail action, followed by a “Previous” / `01 / N` / “Next” pager. Use two card columns on wide desktop only when each remains at least 250px wide; collapse to one column at narrower widths (approximately below 1200px) and on mobile. On narrow screens, center a compact Sun near the top, then stack the heading, cards and pager below it in normal page-scroll flow.
- For project details, retain the current accessible JSON-driven reader and history/focus behavior. Keep `#world` visible while the modal dialog/backdrop stay transparent or lightly tinted. On desktop, reserve roughly x=0–40vw for the planet/scene; start the right reading column around x=51vw and cap it near 760–820px, with only a subtle dark-space gradient directly behind text/media. Fit gallery media within that column. On mobile, use a full-width single-column layout with a stronger local backing so content remains readable while the scene can still show faintly behind it.
- Scope the fade fix by input modality: pointer-focused links/buttons do not pin their scene when root scrolling advances; keyboard-focused content remains visible while it owns `:focus-visible` and releases the scene when focus moves. Continue to reveal offscreen keyboard targets through the main Journey scroll rather than making them unreachable.
- Preserve the current Journey design tokens, local Three.js renderer, manifest normalization, safe media/URL handling, reduced-motion mode, and static reading fallback. Add no new runtime dependency.

## Layout sketch

```text
Desktop My Projects stage                 Project detail
┌─────────────────────────────────────┐   ┌──────────────────────────────┐
│   SUN / molten surface   │ My projects │   │ planet stays visible │ detail│
│   ≈40vw × 50vh           │ [card][card] │   │                      │ copy  │
│                          │ [card][card] │   │                      │       │
│                          │ ‹ 01 / 04 ›  │   └──────────────────────────────┘
└─────────────────────────────────────┘

Mobile: sun above; heading, cards, and pager follow in the same scroll flow.
```

## Interaction and accessibility

- Startup gate is visible from the first paint, uses a polite status while checking and an assertive alert for configuration errors, and includes an example of a valid JSON integer. The underlying page is hidden from assistive technology and cannot receive focus until startup succeeds. Retry is provided for fetch failures; configuration validation errors ask the owner to edit the setting and reload.
- Pagination uses keyboard-operable Previous/Next buttons around a stable, visible `01 / N` page indicator and a stable grid element referenced by `aria-controls`. Give the indicator an accessible name such as “Page 1 of 4.” With zero projects, omit the pager; with one page, show `01 / 01` and natively disabled arrows. For multiple pages, use focusable `aria-disabled="true"` boundary arrows with guarded no-op behavior so activating the final Next or Previous does not drop keyboard focus. Keep focus on the activated pager control after a valid page change. Announce accepted changes through a separate polite, atomic status, e.g. “Page 2 of 4; projects 5 through 8 of 13”; do not mark the whole card grid live. Each card exposes project name, thumbnail alternative text, concise summary, and a detail action. A zero orbit count does not suppress the independently paginated catalog.
- Keep the pager in a stable DOM position outside the replaced grid. After page changes and card/media remeasurement, preserve keyboard focus and the same normalized scroll position within the My Projects stage (not the same percentage of the full Journey document); do not jump the visitor to the top of the page or another stage. Keep the Sun and camera composition stable across page changes. The stage-relative position is authoritative if it cannot be preserved simultaneously with the pager's exact viewport pixel position.
- Keep controls at least 44px high, visible focus indication, descriptive thumbnail alt text, and logical heading order. Do not place animated shader output in the accessibility tree.
- Reduced motion freezes the lava animation and keeps all content and controls immediately available. The static reading fallback continues to show the complete catalog and detail reader.
- Project detail open/close, Escape, browser Back/Forward, hash behavior, and focus restoration retain their current semantics.

## Acceptance criteria

1. A valid integer within the normalized manifest range boots the Journey only after preflight; a delayed preflight keeps the first-paint gate visible and the scene unconstructed.
2. Missing, malformed, negative, fractional, non-number, unsafe, and out-of-range orbit values—including a setting invalidated by a manifest shrink—show a blocking alert before the world, Journey content, focusable controls, or project controls are exposed. Config/manifest fetch failures show a clear startup error and a working retry. Invalid-config errors show the actual value and valid range.
3. Tests cover `orbitCount: 0` with zero and nonzero project manifests, a strict subset, a count equal to all projects, and counts above 32. Only the first N ordered projects appear in orbit; counters describe the featured slice; scene markers remain capped at 32 with all orbit items accessible through the compact control list. The catalog independently pages through all M ordered projects, four per page; tests cover zero projects, a single page, multiple pages, first/last-page boundaries, and a short last page. Every project remains detail-openable and detail previous/next follows the full manifest. Pager tests verify keyboard focus retention, disabled-boundary behavior, `aria-controls`, the page indicator's accessible name, and a concise polite announcement without making the grid live.
4. The My Projects stage follows the final orbit chapter and precedes the return-to-Earth stage in DOM and timeline order, including when the orbit is empty. Pager navigation replaces the four-card slice without leaving the stage, keeps page state and the root Journey scroll synchronized through card/media resizing, preserves pager focus and the same normalized scroll position within the My Projects stage (stage-local progress takes precedence over exact pager viewport position), and reverses cleanly without a nested vertical scrollbar. Browser layout checks cover a four-card page at 390×844 and short landscape, as well as a wide desktop two-column layout and narrower one-column layout; every card and the pager remain reachable before fade-out.
5. At desktop size the Sun's projected bounds are approximately 40vw × 50vh within the left x=5–45vw / y=25–75svh region while the project grid sits to its right; the Sun remains steady through the entire stage. Mobile uses a compact upper Sun then one-column content and remains readable/scrollable.
6. The Sun's lava shader stays visible through the My Projects stage, follows only the return transition fade, and is static under reduced motion. WebGL failure retains the reading fallback.
7. Pointer-click-then-scroll allows the scene to fade. Keyboard focus stays visible/reachable while held and releases the prior scene when focus changes; tests exercise both paths and do not require pointer focus to pin a scene.
8. Project detail screenshots/geometry show the planet in the left ~40%, a readable column starting near x=51vw and capped near 760–820px, and a subtle localized backing on desktop; mobile uses a legible single-column backing with the scene faintly visible. Existing URL/history/focus behavior remains intact.
9. With JavaScript disabled, static About and Contact remain readable; with WebGL unavailable, the full static reading fallback and project reader remain usable. Existing manifest loading, JSON detail rendering, and project/layout/accessibility suites continue to pass.

## Likely implementation/test surfaces

- `index.html` and `assets/journey-v2/styles.css`: first-paint startup gate, static/no-JS fallback, and scene-stage layout.
- New `assets/journey-v2/settings.json` and a small settings validator module; tests for schema and manifest-count bounds.
- `assets/journey-v2/app.js`, `project-presentation.js`, `project-pages.js`, `project-layout.js`, and `scene.js`: startup preflight, featured/full catalog state, timeline, fade focus behavior, and Sun shader.
- `assets/journey-v2/project-pages.css`: transparent right-side project reader.
- `tests/journey-v2/`: unit/browser coverage for delayed startup, malformed and out-of-range settings, fetch retry, manifest shrinkage, 0/subset/all/>32 featured counts, full-catalog pagination/detail reachability, stage ordering and root-scroll synchronization, pointer-versus-keyboard focus, detail background geometry/readability, and reduced motion.

## Open question

- None. The My Projects catalog uses a fixed four-card page size and paginates independently of `orbitCount`; `orbitCount` controls only orbit chapters/controls. The four-card size is a design call for the stage composition, not another JSON setting. This keeps the JSON setting to one simple field and all projects browseable without an expansion state.

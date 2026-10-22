# Playable Systems Map

A dependency-free HTML/CSS/JavaScript portfolio with a native WebGL scene. Current identity, project, capability, and contact content are samples.

## Run locally

From this `portfolio2` directory:

```sh
python -m http.server 5173
```

Open http://localhost:5173/. On Windows, use `py -m http.server 5173` if `python` is unavailable. Serve over HTTP so JavaScript modules load.

## Edit content

Edit `src/content.js`:

- `profile`: name, introduction, roles, about text, and contact links; use `mailto:` for email.
- `projects`: titles, disciplines, summaries, contributions, tools, URLs, and station positions in scene coordinates.
- `capabilities`: capability titles and summaries.

Replace bracketed text and sample `#` URLs before sharing. Keep project IDs aligned with article IDs and station `data-project-id` values in `index.html`. The bootstrap hydrates existing HTML articles: adding/removing projects or capabilities also requires updating that structure. Update station labels and static fallback copy in `index.html` to match edited content, so the page remains useful without JavaScript. Styling lives in `src/styles.css`.

## Controls

- Drag to rotate the scene. Horizontal touch dragging rotates; vertical page scrolling remains available.
- Choose a visible marker or station button to select a project and move to its article. Station buttons support keyboard activation.
- Use the morph control to switch the placeholder between sphere and cube.
- Use the motion control to pause/resume ambient motion. Explicit rotation, selection, and morphing remain available while paused.
- Scroll to change the scene view and active project region.

System reduced motion stops ambient motion and makes explicit morph changes snap to their target. If WebGL fails or its context is lost, text content and native station navigation remain available, with scene controls hidden.

## Scene API

`src/scene.js` exports `createSystemsMapScene(canvas, options)`. `src/main.js` owns content hydration, keyboard station buttons, accessible states, article navigation/focus, scroll progress, and motion-preference changes. The scene owns drawing, pointer interaction, marker picking, and graphics resources.

Options:

- `stations`: `{ id, position: [x, y, z] }` entries in scene units.
- `onStationSelect(id)`: callback for a picked scene marker.
- `mesh`: optional adapter instance; defaults to `createPlaceholderMesh()`.

Returned methods:

| Method | Purpose |
| --- | --- |
| `selectStation(id)` | Highlight a station; unknown IDs clear selection. |
| `setMorphAmount(amount)` | Set the morph target, clamped to 0–1. |
| `setScrollProgress(value)` | Set page progress, clamped to 0–1. |
| `setMotionPaused(value)` | Control ambient motion. |
| `setReducedMotion(value)` | Apply the effective reduced-motion preference. |
| `destroy()` | Release listeners, observers, scheduled frames, and WebGL resources. |

Creation can throw; the bootstrap retains the HTML fallback. It also listens for the canvas `sceneunavailable` event with detail `context-lost` to dispose the scene and restore text navigation.

## Future mesh adapter

`src/mesh-adapter.js` exports `createPlaceholderMesh()` with this contract:

| Member | Contract |
| --- | --- |
| `positions` | Flat XYZ coordinate array in scene units; placeholder uses `Float32Array`. |
| `indices` | Triangle vertex indices, three per triangle, with outward counterclockwise winding; placeholder uses `Uint16Array`. |
| `bounds` | `{ min: [x, y, z], max: [x, y, z] }` enclosing every morph state. Currently not used for automatic framing. |
| `morphTo(amount)` | Update the adapter's `positions` for a 0–1 amount. Placeholder also returns that array; the renderer reads `mesh.positions` after calling this method. |

The adapter owns its geometry and morph behavior. Supply a future adapter at the scene creation call in `src/main.js`:

```js
const scene = createSystemsMapScene(canvas, {
  stations,
  onStationSelect,
  mesh: assetAdapter,
});
```

The example's names represent configured caller values. The existing bootstrap already supplies stations and its selection callback; add the adapter there when available. Author geometry at a scale and position appropriate for the scene's fixed camera and station coordinates.

The user's future mesh file format and morph strategy remain undecided until the asset is supplied and inspected. There is no mesh-file loader or imported-morph pipeline. The page's content model stores project IDs and station positions independently of vertices and assumes no vertex-topology correspondence between a future asset and the procedural sphere/cube placeholder.

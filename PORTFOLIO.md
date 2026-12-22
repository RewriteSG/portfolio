# Editing the portfolio preview

Serve the repository root over HTTP and open /. For example, with Python installed, run `py -m http.server 4186 --bind 127.0.0.1` from the root when that port is free. The preview uses Three.js in assets/journey-v2 and local raleway-variable.woff2 (Fontsource Variable Raleway 5.3.1, Latin, weights 100–900, licensed under Raleway-OFL.txt). No build is needed.

## Replace an example

1. Copy squarefall.json to a new file in the repository root. In settings.json, projects lists every filename in index order. Use featured to select and order the Showcase from those filenames.
2. Set name, genre, summary, role and built. Set the optional contribution field for the short “My work” line on a featured game. Put short engineering contributions in the systems array. The emblem uses palette indices and triangle or quadrilateral points in a 100 × 100 viewBox, or a local SVG file in emblem.svg. Set placeholder to false only once the content and media represent your own project.
3. Set media.src to a short MP4, WebM, GIF or WebP and media.poster to a still image. Paths are relative to /. A 16:9 clip works best. The demo field selects an animated sample only when src is empty.
4. Set links.Play or links.Wishlist to the published game URL. Empty entries are skipped. Set availability for custom status text when no link is published. Put contact links under contacts in settings.json. Use mailto: for email and https:// for profiles.
5. Reload. Test desktop hover, keyboard Enter and Escape, and a single tap on mobile.

## Interactive examples

- With one featured project and encounters enabled, `journey.js` measures the platforms and hands off between the hero, encounters, portrait and Contact. `camera.js` holds the square on its launch column through the destination’s pixel edge before steering to its landing. The wide splash adapts to available space on each side. After the wind-up, scroll.js carries downward dives to Showcase or About unless the visitor reverses. The departing colour dips vertically at the impact point and recedes before landing. Crossing the surface starts a timed splash that settles independently of scrolling and flips on upward crossings. Scroll in either direction to follow the square, or choose Back to top for a direct ascent. The wheel glide in `scroll.js` cancels on reversal. The range stays available with reduced motion or limited rendering. With multiple projects, the square hops between featured games and runs into the full Projects list.
- Case study links use the project name, e.g. `/#case/amalgation`. Renaming a project changes its link. Back, Escape and Close return to the opener. Forward reopens the project at the previous reading position and selected frame during the same visit.
- Select, Align and Attach show close-ups at 4.4, 6.4 and 8.4 seconds in the Amalgation highlight. These are recorded frames. Update the timestamps in `setupAttachment` if recutting this clip. Other media omit the inspector.
- In About, `portrait.js` reveals the original photo through five overlapping shot holes in a mask matching the section background. Only the tiles hit by those shots break. Reduced motion shows the photo immediately. The timeline and public PDF link live in `index.html`.
- Below Contact, tap the scene or use the Aim slider to choose an elevation from 0° to 18°. Fire tests the shot against the target’s near edge and counts hits and misses independently of Flash and Knockback. Reduced motion reports the result immediately. The sandbox is independent from the automatic encounter waves.

The portfolio is independent of the root projects.json manifest. All files here are public. Keep private contact details and credentials out of them.

Use six-digit hex colors in palette. The first sets the emblem tone and tints the active text against the light background. In `appearance.colors`, `background` and `paper` set the two sides of the pixel transitions. The coral `brand` color follows the player through the camera, combat and firing range. Match the fill in `square.svg` when changing it.

## Scrolling

Edit the numeric values under `scroll` in `settings.json` and reload. Missing or out-of-range values use the defaults.

| Setting | Default | Range | Effect |
| --- | ---: | ---: | --- |
| `transitionDistance` | 1 | 0.5 to 3 | Multiplies the space between camera scenes. Try 1.3 for longer transitions on phones and desktop. |
| `wheelMultiplier` | 0.8 | 0 to 3 | Scales vertical wheel and trackpad scrolling. Zero stops vertical wheel scrolling. |
| `wheelGlideMs` | 340 | 50 to 1500 | Time in milliseconds to interpolate 99% of the remaining scroll distance. Repeated wheel inputs extend the destination. Reversing cancels the previous glide. |
| `navigationMs` | 2100 | 300 to 8000 | Full adjacent scene link duration in milliseconds. Short trips take less time. |
| `directNavigationMs` | 2250 | 300 to 8000 | Duration in milliseconds for long links that skip scenes, including the ascent from Contact. |

Touch uses browser scrolling. Vertical trackpad and wheel gestures share continuous interpolation. Reduced motion applies the multiplier immediately.

## Global settings

- `showPlaceholders` is false for the public portfolio. Set it to true to include example projects in the index. Add their filenames to `featured` to preview them in Showcase. When the only visible project is featured, its detail button replaces the duplicate index.
- `media.src` is the short gameplay highlight. Set `media.poster` to a still for reduced motion and `media.full` to an optional local MP4 or WebM under `assets/` for the full recording link. The full recording path is configured in the project JSON.
- `media.gallery` optionally lists local screenshots and GIFs under `assets/`. Visitors can expand the screenshot collection inside the case study and open each original image. YouTube recordings use a link in `links`.
- The six archived projects use their own JSON files and project-prefixed media filenames under `assets/`. The public catalog includes them alongside Amalgation; Showcase currently features Amalgation and Quicc Maff Tower Defense.
- Set `animation.typingMs` to zero to display the name immediately while retaining the interactive actor.
- Separate paragraphs in a project's `built` field with a blank line (`\n\n` in JSON). Start a paragraph with `## Heading` on its own line for a case-study section. Enclose code names in backticks. All other content is plain text.

- animation controls hero movement, transition and typing timing in milliseconds. Set enabled to false for a static experience. Reduced motion takes priority.
- `visuals.bloom` controls the glow in the normal renderer.
- cursor.diameterPx sets the undocked circle diameter. cursor.thicknessPx sets the outline thickness, including when docked. Both use CSS pixels and default to 18 and 1 respectively.
- smoke controls lifetimeMs, radius in CSS pixels and opacity from 0 to 1. Set enabled to false to keep the custom pointer without smoke.
- audio starts muted. Set enabled to false to disable the toggle. Frequency is in Hz. Volume is capped at 0.12.
- profile.bio and profile.approach populate About. The desktop editor is available via `Tools/Project Editor/Launch.cmd`.
- copy controls metadata, navigation, controls, hero text, headings, project labels and messages. Preserve {name} in image descriptions. The HTML contains fallback text for visitors without JavaScript.
- appearance controls colors, typography and layout. Numeric keys end in their CSS units. Px means pixels, Em scales with the parent font, Vw is a percent of viewport width and Svh is a percent of small viewport height. Responsive limits still apply.
- Open /?arcade#showcase on localhost for the multi-project preview. It adds Ascension to the selected features and includes the hidden examples in Projects without changing settings.json. The two-column grid stacks on narrow screens. Scrolling past it slides the directory into view. Reduced motion uses consecutive vertical sections.
- An empty featured array leaves the Showcase empty. Omitting featured lists all projects.
- Images display directly. The poster is used for video. Browser support for MOV depends on the codec.

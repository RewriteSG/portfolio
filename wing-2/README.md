# Editing the portfolio preview

Serve the repository root over HTTP and open /wing-2/. For example, with Python installed, run `py -m http.server 4186 --bind 127.0.0.1` from the root when that port is free. The preview uses the existing Raleway font and Three.js in assets/journey-v2. No build is needed.

## Replace an example

1. Copy squarefall.json to a new file in wing-2/. In settings.json, projects lists every filename in index order. Use featured to select and order the Showcase from those filenames.
2. Set name, genre, summary, role and built. Put short engineering contributions in the systems array. The emblem uses palette indices and triangle or quadrilateral points in a 100 × 100 viewBox, or a local SVG file in emblem.svg. Set placeholder to false only once the content and media represent your own project.
3. Set media.src to a short MP4, WebM, GIF or WebP and media.poster to a still image. Paths are relative to /wing-2/. A 16:9 clip works best. The demo field selects an animated sample only when src is empty.
4. Set links.Play or links.Wishlist to the published game URL. Empty entries are skipped. Set availability for custom status text when no link is published. Put contact links under contacts in settings.json. Use mailto: for email and https:// for profiles.
5. Reload. Test desktop hover, keyboard Enter and Escape, and a single tap on mobile.

The preview is independent of the root projects.json manifest. All files here are public. Keep private contact details and credentials out of them.

Use six-digit hex colors in palette. The first sets the cursor, smoke and active text.

## Global settings

- animation controls hero movement, transition and typing timing in milliseconds. Set enabled to false for a static experience. Reduced motion takes priority.
- visuals.mode accepts Normal, Posterized or Voxelized. Smaller voxelSize values make larger blocks. Adjust posterLevels for color bands and bloom for glow.
- cursor.diameterPx sets the undocked circle diameter. cursor.thicknessPx sets the outline thickness, including when docked. Both use CSS pixels and default to 18 and 1 respectively.
- smoke controls lifetimeMs, radius in CSS pixels and opacity from 0 to 1. Set enabled to false to keep the custom pointer without smoke.
- audio starts muted. Set enabled to false to disable the toggle. Frequency is in Hz. Volume is capped at 0.12.
- profile.bio and profile.approach populate About. The desktop editor is available via `Tools/Project Editor/Launch.cmd`.
- copy controls metadata, navigation, controls, hero text, headings, project labels and messages. Preserve {current} and {next} for the mode toggle and {name} in image descriptions. The HTML contains fallback text for visitors without JavaScript.
- appearance controls colors, typography and layout. Numeric keys end in their CSS units. Px means pixels, Em scales with the parent font, Vw is a percent of viewport width and Svh is a percent of small viewport height. Responsive limits still apply.
- An empty featured array leaves the Showcase empty. Omitting featured lists all projects.
- Images display directly. The poster is used for video. Browser support for MOV depends on the codec.

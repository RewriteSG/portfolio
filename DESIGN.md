---
name: "Wing-2"
description: "Hazwan’s interactive Unity portfolio at /wing-2/"
colors:
  background: "#20244a"
  paper: "#fff7e9"
  ink: "#20244a"
  paperAccent: "#ab342c"
  paperMuted: "#535674"
  paperText: "#383d62"
  text: "#fff7e9"
  accent: "#ffdb78"
  muted: "#bbc1e2"
  heroGlow: "#553455"
  intro: "#dce0ff"
  secondary: "#dce0ff"
  detail: "#383d62"
  media: "#161937"
  echo: "#ff846b"
  brand: "#ff846b"
  brandHighlight: "#fff7e9"
  cursor: "#fff7e9"
  smoke: "#ffcfaf"
  guide: "#bbc1e2"
  line: "#c3c7ff40"
  prompt: "#ffdb78"
  guideLine: "#ffdb7829"
  dustMask: "#00000099"
  explosion: "#ffb447"
typography:
  display: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(1.55rem, min(7.25vw, 12svh), 6rem)", "fontWeight": 860, "lineHeight": 0.98, "letterSpacing": "-0.04em"}
  heading: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(2.875rem, 5vw, 4.875rem)", "fontWeight": 700, "lineHeight": 1.15, "letterSpacing": "-0.04em"}
  project: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(26px, 2.9vw, 40px)", "fontWeight": 700, "letterSpacing": "-0.035em"}
  row: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(32px, 3.4vw, 58px)", "fontWeight": 700, "letterSpacing": "-0.035em"}
  summary: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(1rem, 1.2vw, 20px)", "fontWeight": 400, "lineHeight": 1.55}
  header: {"fontFamily": "Raleway, sans-serif", "fontSize": "15px", "fontWeight": 600}
  tools: {"fontFamily": "Raleway, sans-serif", "fontSize": "14px", "fontWeight": 600}
  inspect: {"fontFamily": "Raleway, sans-serif", "fontSize": "16px", "fontWeight": 600}
  contact: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(23px, 3vw, 44px)", "fontWeight": 400}
rounded:
  docked: "6px"
spacing:
  gutter: "clamp(18px, 5vw, 100px)"
  section: "clamp(48px, 9svh, 120px)"
  galleryGap: "clamp(96px, 8vw, 132px)"
  linkGap: "48px"
  mobileGalleryGap: "90px"
components:
  navigation: {"typography": "{typography.header}", "textColor": "{colors.text}"}
  sound: {"typography": "{typography.tools}"}
  sound-on: {"textColor": "{colors.accent}"}
  inspect: {"typography": "{typography.inspect}", "padding": "12px 0"}
  row: {"padding": "clamp(24px, 3vw, 46px) 0", "width": "100%"}
  contact: {"typography": "{typography.contact}", "padding": "10px 0"}
  preview: {"width": "min(29vw, 440px)"}
---
# Design System: Wing-2

## Overview

**Creative North Star: "Playable developer showcase"**

Wing-2 makes the developer’s experiments visible. A square actor aims across the page, echoes trace its movement and coordinate guides follow the pointer.

The page stays flat around those effects. Open space between gameplay clips gives the animated encounters room to move. In the project index, a floating preview brings the selected game forward while the other titles stay in view.

**Key Characteristics**

- Technical details in the coordinate readout, project emblems and the Showcase method suffix.
- Expressive motion in the actor, smoke trail and gameplay transitions.
- Flat editorial layouts with staggered footage and ruled project rows.

## Colors

Home and About use indigo with warm white titles and pale lavender copy. The fixed header stays indigo. Showcase, the project index, case studies and Contact use warm white with indigo headings and slate copy. The keys above map to `appearance.colors` in `wing-2/settings.json`.

- Gold marks Watch gameplay, Fire, navigation and focus on indigo. Deep red marks links and focus on light surfaces.
- The coral square carries its color through the hero, camera, encounters and firing range. The four echoes fade from 32% to 11% opacity. The firing target is periwinkle.
- Pixel edges travel with the document. Visible edges ripple at up to 24 fps as chips lift from the boundary and return. Place them halfway between scenes and keep them static for reduced motion. Fade the content during the dive so the edge stays visible behind the square.

**The Project Color Rule.** Use the first palette entry for each game’s emblem. Cap its OKLCH lightness at 48% for the inspection link and active title, with an indigo mix as a fallback. Amalgation uses deep red (`#ab342c`). Preserve original colors in gameplay footage.

## Typography

The local `wing-2/raleway-variable.woff2` face covers weights 100–900 with a sans-serif fallback. The code-like punctuation shares the heading face. Coordinate labels and project numbers use lining tabular figures.

### Hierarchy

- **Display and heading** use tight tracking. The name scales with both viewport width and height. Section titles scale independently. Reserve the deep red method suffix for `Showcase.Play();`.
- **Project and row** separate browsing from scanning. The single feature places its title beside the footage on desktop and below on phones. The larger index title anchors the emblem, number and systems list.
- **Summary and detail** use open leading. Limit summaries to 50ch. Detail copy uses 1.6 line height with a fluid 16–22px size.
- **Labels** range from 11px coordinates to 14–18px metadata. Keep the role at 1.18em relative to the introduction.

## Layout

The hero fills at least 100svh. Place the name, combat intro and gameplay link on the left and the 10:7 stage on the right in a 54% and 46% split. The stage grows to 116% of its column, capped at 76svh and 58rem. The fixed header reserves 80px for anchor navigation. Below the hero, center the page and footer within 1380px and apply the gutter and section spacing above.

One featured game uses a 58fr/37fr split with a 5% gap. Hide the index when it would repeat that sole game. Multiple features repeat every three projects. Divide the first row into 54% and 39% columns with a 7% gap. Lower the second item by 16vw. Center the third across both columns at 66% width. The profile splits 52fr/48fr with a 6vw gap. Limit the body copy to 62ch. Place Aim and its angle above Flash, Knockback and a filled gold Fire button. Reserve space for the live score before the first shot. The detail view uses 56fr/44fr, a 5vw gap and a 1500px maximum.

| Condition | Adaptation |
| --- | --- |
| 901–990px wide | Tighten navigation and tool gaps to 16px and 4px. |
| Up to 900px | Use a 90px two-row header and stack dialog content with a 30px gap. |
| Up to 760px, coarse pointer or no hover | Stack gallery items 90px apart, stack the profile and move systems below each row title. Hide floating previews. |
| Up to 760px wide | Section headings use clamp(27px, 8vw, 46px). In portrait or below 560px wide, stack the stage above the introduction and set the name at 8.3vw up to 3.5rem. |
| Up to 520px | Keep a 44px sound control with its accessible label. Let systems span the remaining columns. |
| Up to 400px and 370px | At 400px the profile gap becomes 40px. At 370px use 28px row titles and hide navigation parentheses. |
| Up to 500px tall | At widths of 560px and above, use a single 54px header and a compact two-column hero with a stage up to 80svh wide. |

## Elevation & Depth

Keep the gallery and project list on the page plane. The header becomes opaque after 20px of scrolling. Use faint gold dust on the indigo hero. The actor supplies its own light through the renderer. Smoke uses screen blending. The full-screen dialog hides the custom pointer and guides.

**Shadow Vocabulary**

- The floating preview casts `0 15px 45px #0004` above the list.
- The fallback actor uses `drop-shadow(0 0 26px #ff846b60)`. Emblem glow scales with project bloom and uses 42% of the local tone.
- Coordinate labels use a 1px vertical text shadow with 3px blur in the page color.

## Shapes

Square footage edges and 1px rules frame the angular artwork. Project emblems occupy 1.12em and use local SVGs or triangles and quadrilaterals on a 100 × 100 grid. The 18px circular pointer has a 1px stroke and takes on rounded rectangular corners when docked. The floating preview uses 14px corner marks in the project color.

## Components

### Navigation and tools

The fixed header pairs a text-only Hazwan home link with section links and a sound control. Keep at least 44px of target height. Hover, current location and pressed sound use gold. Underline active navigation and sound. Sound starts muted. Disabled buttons retain 55% opacity.

### Hero and effects

The actor occupies 45% of the stage width. The default float period is 9.425s. The name appears immediately. Hero smoke lasts 900ms at 16% opacity. The camera follows the actor through the pixel surface to the featured platform and handing off to the first wave. On phones the opening encounter waits at least 2.4 seconds.

Ease wheel notches over 340ms at 80% of their nominal travel. Drop pending motion on reversal. Keep touch, fine gestures, zoom, dialog scrolling and reduced motion native. Give the camera extra scroll distance between sections. For navigation clicks, aim for 2.1 seconds between adjacent sections and 2.25 seconds for a direct jump. Accelerate for the first fifth of the move, hold a steady speed, then decelerate over the final fifth. At the end of the wind-up, finish downward dives into Showcase and About automatically. Reverse input cancels immediately. Upward scrolling stays manual.

For the single featured game, follow the flat 2D square and its rifle. Keep the solid coral fill (`#ff846b`) and silhouette as it winds up and dives through the pixel surface. Dip the departing colour vertically at the impact point for about half a second, independently of the square’s path. Use the incoming colour for broad curling crests and scattered droplets. Hold the launch column until the square clears the water, then steer toward the landing. The flight has no stars. The surface splashes in reverse on upward crossings and settles over 1.04 seconds even when scrolling stops. Dive toward the featured gameplay, dive from combat to the portrait, then follow a shot to the GitHub platform. A 280ms streak and four chips mark touchdown. Reversing scroll retraces the route. A long navigation jump travels directly between platforms, with a single ascent back to Home. Keep the header accessible throughout and finish reading the previous controls before starting a new transition. Five overlapping shots reveal the face. Each shot clears only its local impact area. Untouched pixels stay in place. Keep Replay below it and the standalone firing range below Contact.

Reduced motion or limited rendering keeps a still presentation and skips automatic gallery playback and animated dialog entry.

### Showcase

Each feature is one button containing footage, emblem, title, genre, summary and the inspection link text. Hover or keyboard focus raises the emblem 2px, scales it to 1.09 and underlines the inspection text. Use the title and action as the accessible name and the summary as its description. The visible clip nearest the viewport center plays while the page is active. Leave up to 15 seconds of uninterrupted playback between waves. Respect a manual pause through Back and Forward. Failed media keeps a centered message inside the frame. Present a single Retry action and return keyboard focus to the player on recovery. Project loading errors offer Retry.

### Project index and preview

Each ruled button allocates 5%, 46%, 44% and 5% to the number, title, systems and arrow. Mouse movement or visible keyboard focus opens the preview on eligible devices. The emblem and title sit above gameplay. Place the preview above or below the active row. The preview ignores pointer events.

### Detail dialog

Move the same player into detail and return it on close to preserve playback. The selected media expands from its source in 420ms using `cubic-bezier(.2,.8,.2,1)`. Keep Close in a sticky 68px bar. At widths up to 900px with at least 540px of height, use a 52px bar and keep the clip pinned beneath it while the case study scrolls. Follow the description with role, contributions and available actions or availability text. Back, Escape and Close return focus to the opener. Forward restores the reading position and selected frame in the same session. On screens 540–720px tall and up to 900px wide, the controls scroll away while the clip stays pinned. Amalgation’s three frame controls pause playback to inspect the ram head. Resume restores the original player. Play and pause follow the player state.

### Contact and project actions

Use wrapping text links with a 1px deep red underline and an outward arrow. Leave 18px between lines and 48px between links. Contact type is larger than the actions inside the dialog.

## Do's and Don'ts

### Do:

- **Do** keep gameplay at 16:9 with the full frame visible.
- **Do** pair the 2px focus outline with a 4px offset.
- **Do** keep project details one tap away when hover previews disappear.

### Don't:

- **Don't** apply the preview frame’s corner marks and shadow to gallery footage.
- **Don't** let decorative effects intercept pointer input.
- **Don't** require animation or sound to identify a project or open its details.

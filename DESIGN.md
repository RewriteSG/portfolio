---
name: "Wing-2"
description: "Hazwan’s interactive Unity portfolio at /wing-2/"
colors:
  background: "#060810"
  text: "#f3f7ff"
  accent: "#65ffeb"
  muted: "#a9bbce"
  heroGlow: "#0c222a"
  intro: "#bdcbe1"
  secondary: "#c0cede"
  detail: "#c4d2e3"
  media: "#0e1421"
  echo: "#62eeec"
  brand: "#67fff0"
  brandHighlight: "#eaffff"
  cursor: "#eff6f6"
  smoke: "#dbe3eb"
  guide: "#a0b3bf"
  line: "#b0c6de30"
  prompt: "#d2deeb"
  guideLine: "#c7e6ef20"
  dustMask: "#00000099"
  explosion: "#ff972f"
typography:
  display: {"fontFamily": "Raleway, sans-serif", "fontSize": "clamp(1.55rem, min(4.7vw, 7svh), 5rem)", "fontWeight": 750, "lineHeight": 1.09, "letterSpacing": "-0.04em"}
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
  mode: {"typography": "{typography.tools}"}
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

Wing-2 makes the developer’s experiments visible. A square actor aims across the page, echoes trace its movement and coordinate guides follow the pointer. Switching from Normal to Posterized or Voxelized lets visitors see how rendering changes the same scene.

The page stays flat around those effects. Open space between gameplay clips gives the animated encounters room to move. In the project index, a floating preview brings the selected game forward while the other titles stay in view.

**Key Characteristics**

- Technical details in the coordinate readout, project emblems and the Showcase method suffix.
- Expressive motion in the actor, smoke trail and gameplay transitions.
- Flat editorial layouts with staggered footage and ruled project rows.

## Colors

Bright aqua marks interaction on a near-black blue field. The names below describe the defaults in `wing-2/settings.json`. The keys in the frontmatter match `appearance.colors` and become `--colors-*` properties through `wing-2/config.js`.

### Primary

- **Electric aqua** carries the role, the Showcase suffix, selection background, active navigation and focus. The two facets of the brand mark use a slightly lighter aqua and an icy highlight.
- **Teal glow** sits behind the actor. Four translucent echoes diminish from 32% to 11% opacity.

**The Project Color Rule.** Use the first palette entry for each game’s emblem tone, inspection link and active title. Keep the global accent for navigation and keyboard focus.

Amalgation uses aqua (`#65ffeb`). The sample projects Ascension and Overdrive use violet (`#c398ff`) and orange (`#ff9b54`). Read these from the project files each time.

### Neutral

- **Midnight blue** fills the page and dialog. Media sits on a lighter blue-black field. Translucent steel lines divide sections.
- **Ice white** carries titles. Cooler gray-blue shades distinguish the intro, summaries, detail copy and muted metadata. The pointer ring and smoke use pale neutrals above the quieter coordinate labels.

## Typography

The local `wing-2/raleway-variable.woff2` face covers weights 100–900 with a sans-serif fallback. The code-like punctuation shares the heading face. Coordinate labels and project numbers use lining tabular figures.

### Hierarchy

- **Display and heading** use tight tracking. The name scales with both viewport width and height. Section titles scale independently. Reserve the aqua method suffix for `Showcase.Play();`.
- **Project and row** separate browsing from scanning. The single feature places its title beside the footage on desktop and below on phones. The larger index title anchors the emblem, number and systems list.
- **Summary and detail** use open leading. Limit summaries to 50ch. Detail copy uses 1.6 line height with a fluid 16–22px size.
- **Labels** range from 11px coordinates to 14–18px metadata. Keep the role at 1.18em relative to the introduction.

## Layout

The hero fills at least 100svh. Its centered 10:7 stage fits the narrowest of the available width, 76svh and 58rem. The fixed header reserves 80px for anchor navigation. Below the hero, center the page and footer within 1380px and apply the gutter and section spacing above.

One featured game uses a 58fr/37fr split with a 5% gap. Hide the index when it would repeat that sole game. Multiple features repeat every three projects. Divide the first row into 54% and 39% columns with a 7% gap. Lower the second item by 16vw. Center the third across both columns at 66% width. The profile splits 52fr/48fr with a 6vw gap. Limit the body copy to 62ch. Place Aim and its angle above Flash, Knockback and a filled aqua Fire button. Reserve space for the live score before the first shot. The detail view uses 56fr/44fr, a 5vw gap and a 1500px maximum.

| Condition | Adaptation |
| --- | --- |
| 901–990px wide | Tighten navigation and tool gaps to 16px and 4px. |
| Up to 900px | Use a 90px two-row header and stack dialog content with a 30px gap. |
| Up to 760px, coarse pointer or no hover | Stack gallery items 90px apart, stack the profile and move systems below each row title. Hide floating previews. |
| Up to 760px wide | Section headings use clamp(27px, 8vw, 46px). In portrait, split the name across two lines. Cap it at 6svh and 2.65rem. |
| Up to 520px | Keep a 44px sound control with its accessible label. Let systems span the remaining columns. |
| Up to 400px and 370px | At 400px the profile gap becomes 40px. At 370px use 28px row titles and hide navigation parentheses and the mode icon. |
| Up to 500px tall | Limit the stage to 53svh. At widths of 560px and above use a single 54px header and shrink the stage to 43svh when the screen is 370px tall or shorter. |

## Elevation & Depth

Keep the gallery and project list on the page plane. The header becomes opaque after 20px of scrolling. Keep the backdrop solid midnight with faint dust. The actor supplies its own light through the renderer. Smoke uses screen blending. The full-screen dialog hides the custom pointer and guides.

**Shadow Vocabulary**

- The floating preview casts `0 15px 45px #000a` above the list.
- The fallback actor uses `drop-shadow(0 0 16px #36e4dd55)`. Emblem glow scales with project bloom and uses 42% of the local tone.
- Coordinate labels use a 1px vertical text shadow with 3px blur in the page color.

## Shapes

Square footage edges and 1px rules frame the angular artwork. Project emblems occupy 1.12em and use local SVGs or triangles and quadrilaterals on a 100 × 100 grid. The 18px circular pointer has a 1px stroke and takes on rounded rectangular corners when docked. The floating preview uses 14px corner marks in the project color.

## Components

### Navigation and tools

The fixed header pairs a faceted mark with section links and two compact controls. Keep at least 44px of target height. Hover, current location and pressed sound use aqua. Sound starts muted. Mode cycles through Normal, Posterized and Voxelized. Disabled buttons retain 55% opacity.

### Hero and effects

The actor occupies 45% of the stage width. The default float period is 9.425s. The name appears immediately. Hero smoke lasts 900ms at 16% opacity. The camera follows the actor into a close-up before pulling back to the featured platform and handing off to the first wave. On phones the opening encounter waits at least 2.4 seconds.

Give wheel notches a short 235ms glide. Drop pending motion on reversal. Keep touch, fine gestures, zoom, dialog scrolling and reduced motion native. Hold titles briefly within their section padding as the footage opens from a wide crop, the range explanation enters and the GitHub underline extends. Keep scroll reversible and never force a section stop.

For the single featured game, follow the flat 2D square and its rifle. Keep the original face gradient and silhouette throughout the zoom. Frame its angled silhouette at roughly two thirds of the available short dimension. Four square echoes and star trails establish depth. Dive toward the featured gameplay, leap sideways from combat into the firing range, then follow a shot to the GitHub platform. A 280ms streak and four chips mark touchdown. Reversing scroll retraces the route. A long navigation jump travels directly between platforms, with a single ascent back to Home. Keep the header accessible throughout and finish reading the previous controls before starting a new close-up.

Reduced motion or limited rendering keeps a still presentation and skips automatic gallery playback and animated dialog entry.

### Showcase

Each feature is one button containing footage, emblem, title, genre, summary and the inspection link text. Hover or keyboard focus raises the emblem 2px, scales it to 1.09 and underlines the inspection text. Use the title and action as the accessible name and the summary as its description. The visible clip nearest the viewport center plays while the page is active. Leave up to 15 seconds of uninterrupted playback between waves. Respect a manual pause through Back and Forward. Failed media keeps a centered message inside the frame. Present a single Retry action and return keyboard focus to the player on recovery. Project loading errors offer Retry.

### Project index and preview

Each ruled button allocates 5%, 46%, 44% and 5% to the number, title, systems and arrow. Mouse movement or visible keyboard focus opens the preview on eligible devices. The emblem and title sit above gameplay. Place the preview above or below the active row. The preview ignores pointer events.

### Detail dialog

Move the same player into detail and return it on close to preserve playback. The selected media expands from its source in 420ms using `cubic-bezier(.2,.8,.2,1)`. Keep Close in a sticky 68px bar. At widths up to 900px with at least 540px of height, use a 52px bar and keep the clip pinned beneath it while the case study scrolls. Follow the description with role, contributions and available actions or availability text. Back, Escape and Close return focus to the opener. Forward restores the reading position and selected frame in the same session. On screens 540–720px tall and up to 900px wide, the controls scroll away while the clip stays pinned. Amalgation’s three frame controls pause playback to inspect the ram head. Resume restores the original player. Play and pause follow the player state.

### Contact and project actions

Use wrapping text links with a 1px aqua underline and an outward arrow. Leave 18px between lines and 48px between links. Contact type is larger than the actions inside the dialog.

## Do's and Don'ts

### Do:

- **Do** keep gameplay at 16:9 with the full frame visible.
- **Do** pair the 2px focus outline with a 4px offset.
- **Do** keep project details one tap away when hover previews disappear.

### Don't:

- **Don't** apply the preview frame’s corner marks and shadow to gallery footage.
- **Don't** let decorative effects intercept pointer input.
- **Don't** require animation or sound to identify a project or open its details.

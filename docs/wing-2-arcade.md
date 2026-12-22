# Showcase.Play() — Pixel arcade preview

## Visitor experience

Visitors can compare games by watching gameplay, then open a cabinet to see Hazwan’s role and technical contributions. The private preview uses Amalgation, Ascension and Overdrive. The last two are examples. Keep the public Amalgation-only layout and its placeholder settings unchanged.

## Scene and motion

- Keep the heading pinned above a continuous cream arcade. Give the cabinets detailed marquees, speakers, joysticks, buttons and coin slots. Use subtle parallax in the background. Align the bases on one floor and vary the roof heights slightly.
- Size the desktop viewport for three complete cabinets. With exactly three games, start with the first cabinet centred, show all three at the midpoint and finish with the last centred. Extend the illustrated arcade into the space at either end. This gives the row room to move without duplicating games.
- The square dives onto the first roof. Scrolling down moves the arcade left. The square walks along each roof, hops across the gap and lands with a brief squash and pixel burst. Tie the pose and position to scroll progress so reversing retraces the jumps. Stopping holds the current position without snapping.
- Play only the cabinet closest to the viewport centre. Other screens show posters. Keep the name on the marquee and the full description inside the existing case study. Closing it restores the cabinet, scroll position and keyboard focus.
- On the final cabinet, release the pinned scene and continue the existing vertical dive to About. Preserve the automatic landing, reverse cancellation and water effects.

## Project Editor

Add an Arcade Cabinet panel separate from the game emblem. Import passive SVG artwork through Assets. Let the author replace the entire silhouette, adjust the cabinet height, drag and resize the gameplay rectangle and place a horizontal landing line with adjustable endpoints. Preview the video and square against the artwork before saving.

Store the screen and landing coordinates relative to the artwork so they scale together. Keep the screen inside the artwork bounds and the landing line wide enough for the square. Show a clear validation message for invalid placements. Offer a reset to the default cabinet using the existing palette and emblem. Reuse the existing SVG safety checks.

## Build and acceptance checks

1. In the private preview, extend the Project Editor import, save and reload workflow. Check a custom silhouette, a missing SVG and a reset. The existing game emblem must remain unchanged.
2. In wing-2/portfolio.js, select the active preview by horizontal position and support the square’s journey with multiple projects. In wing-2/journey.js and wing-2/scroll.js, use measured roof endpoints for entry, jumps and exit. Check one, three and more than three projects.
3. Verify continuous travel, both directions, direct controls, Skip to About and case study return. Check that the square reaches the first and final roofs even after resizing.
4. On phones, fit one cabinet with a glimpse of its neighbor. Provide keyboard-accessible project controls and a static list with posters under reduced motion. Verify the public page never includes example games.

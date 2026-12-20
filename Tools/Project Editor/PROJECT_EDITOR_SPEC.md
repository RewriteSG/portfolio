# Portfolio Project Editor

## Goal

Give Hazwan one desktop application for managing the content, creative assets, appearance and interactive settings of his portfolio. The first release uses the existing `/wing-2/` website and the bundled EditorKit 0.1.0 .NET framework.

The editor lives in `Tools/Project Editor/`. Its output remains an ordinary static website served from `wing-2/`, so the portfolio can be hosted independently of the editor.

## Editor workspace

- Top toolbar — Save, Discard, Undo, Redo, preview editing toggle and viewport selector.
- Left panel — Projects, Showcase, Page Content, Appearance, Effects and Assets.
- Center panel — interactive website preview with desktop, tablet and mobile viewport presets.
- Right panel — contextual inspector with editable properties for the selected project, section, text element, effect or asset.
- Follow EditorKit's Unity-inspired controls, property labels, validation and history conventions. Provide appropriate inputs for strings, numbers, colors, choices, booleans, references and editable collections.
- In preview editing mode, clicking a supported page element selects and reveals its corresponding inspector field. Normal preview mode allows the website's usual navigation and interactions.

## Editing scope

### Projects and Showcase

- Create, duplicate, rename, reorder and delete projects; edit the independent featured-project selection and ordering.
- Edit project names, genres, summaries, placeholder status, roles, contributions, systems, availability text and links.
- Select project videos, image previews, posters and sample demos.
- Edit color palettes and emblem glow. Import SVG emblems or visually create and edit triangle and quadrilateral shapes, their points and palette colors.
- Show how the selected project appears in the Showcase, project index, hover preview and project detail dialog.

### Page content

- Edit site title, description, brand, navigation labels, hero name, role, introduction and scroll prompt.
- Edit headings and their code-styled suffixes, About text, Contact links, project detail labels, buttons, tooltips, accessible names, empty/error messages and footer copy.
- Move user-facing strings currently embedded in HTML or JavaScript into editable configuration with defaults that preserve the current page's text and behavior.

### Appearance and effects

- Edit the website's colors, fonts, typography sizes, spacing and relevant layout dimensions while keeping its existing section structure.
- Edit visual mode, bloom, voxel and posterization settings, cursor size and thickness, smoke parameters, animation enablement and timing, and audio settings.
- Edit encounter enablement, delays, hero and enemy parameters, wave names and enemy sequences, particle count, shake, slow motion and flash.
- Support property-level and settings-group reset to original defaults.

### Assets

- Browse local project assets and preview images and videos.
- Import assets through a file picker or drag and drop and choose them from relevant inspector controls.
- Stage copies in the current draft. On Save, write them to appropriate local paths under `wing-2/` and update the references.
- Show asset usage and preserve valid references when files or projects are renamed. Confirm potential loss before deleting referenced assets or intentionally removing saved records.

## Draft and persistence model

- Open the actual `wing-2/settings.json` and referenced project JSON files. Retain existing values, including nested arrays, dictionaries and emblem geometry.
- Use EditorKit history for global undo/redo across content, settings, project changes and staged assets.
- Draft changes update the embedded preview without writing to the website's saved files. The preview should also reflect added and deleted projects and pending asset imports.
- Save validates the draft and applies its file changes consistently to the real site. Provide actionable error messages and retain recoverable draft state if saving fails.
- Discard restores the last saved site and removes pending changes and imports from the draft.
- Detect external file modifications before replacing those files, offering a way to resolve conflicts without silently losing either version.
- Website configuration changes must preserve a usable default site, known links, keyboard interactions, reduced-motion behavior and responsive layouts.

## First-release boundary

The supported target is `/wing-2/`. Design the document-loading and saving boundary so future portfolio versions can be supported through a folder selector. Page sections are fixed in the first release. Editable colors, fonts, spacing and other presentation parameters are in scope.

## Existing inputs and technical assumptions

- `wing-2/settings.json` contains project order, featured order, profile, contacts, visual, audio, animation, smoke, cursor and encounter settings.
- `wing-2/squarefall.json`, `wing-2/ascension.json` and `wing-2/overdrive.json` contain the initial project records.
- `wing-2/index.html`, `hero.css`, `portfolio.css`, `hero.js`, `portfolio.js`, `media.js` and `encounters.js` contain page strings and appearance/effect behavior that may need configuration bindings.
- The bundled `Tools/Project Editor/EditorKit-0.1.0` includes a .NET 10 starter and local NuGet packages. Its runtime, custom editor integration and embedded browser support require verification against the included documentation and APIs.
- The website must remain deployable as static files with its existing assets. The local preview should serve draft content safely through an appropriate local-only mechanism.

## Acceptance criteria

1. Launch the editor and load the current portfolio without losing any existing content or changing its visual defaults.
2. Create, duplicate, edit, reorder and remove projects and independently select their Showcase order. The website preview reflects the draft.
3. Import a local gameplay video and poster, edit metadata and links, and draw or import an emblem; all appear in the preview and the saved portfolio.
4. Edit all user-facing site copy and metadata from the tool, including text previously hardcoded in the page and scripts.
5. Change colors, typography, spacing, animation, cursor, smoke, visuals, audio and encounter values and see the equivalent website behavior. Reset individual values and settings groups.
6. Switch preview viewport presets and use click-to-select editing. Normal preview mode supports the existing website interactions.
7. Undo and redo changes across multiple settings and project operations. Discard returns the editor and preview to the last saved state, including staged asset operations.
8. Save, close and reopen the editor. The normal `/wing-2/` page contains the saved changes and runs independently. Invalid drafts or failed writes provide clear feedback and preserve recoverable state.
9. Validate the site at desktop, tablet and mobile widths and check the existing keyboard, project detail, error recovery and reduced-motion behavior.

## Implementation sequence

1. Verify EditorKit startup, available controls, history, custom field capabilities and an embedded interactive preview in the supplied .NET environment.
2. Define the editable portfolio document and draft/save behavior, including asset staging and validation. Externalize text and appearance values while preserving current defaults.
3. Build the workspace and project, page content, settings and asset inspectors. Add responsive draft preview and click-to-select integration.
4. Implement the visual emblem editor, reset behavior and global history integration.
5. Complete the end-to-end acceptance scenarios and review the resulting editor and static site.

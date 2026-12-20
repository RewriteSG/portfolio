# .NET desktop editor framework

**Functional specification · Draft 0.1 · EditorKit is a working name**

## Purpose

How can a C# developer build a desktop tool that lets designers create, inspect and edit structured data without hand-editing files or learning the storage format?

The developer defines the model, composes the window and decides how data reaches disk. The designer works with readable fields, previews and collections. The framework supplies the reusable editing behavior. A portfolio editor is the first example. No project-specific fields belong in the framework.

**Decision status.** Sections 1–5 specify the agreed capabilities. Section 6 proposes detailed behavior where decisions are still needed. Section 7 proposes delivery order. Section 8 defines acceptance scenarios for the full framework. API names and examples are illustrative.

## 1. Application and controls

| ID | Requirement |
| --- | --- |
| UI-1 | Support Windows, macOS and Linux using Avalonia. A developer can build and launch a complete app in C# without writing XAML or learning Avalonia APIs. Allow direct access to native Avalonia controls when needed. |
| UI-2 | Developers construct named containers, set properties and add children explicitly. The developer controls panel layout. Designers cannot dock, rearrange or resize panels. Code can add, insert, remove, reorder, hide, show, disable and enable controls at runtime. |
| UI-3 | Provide reusable typed inputs for text, multiline text, numbers, booleans, choices and files. Support nested objects, image previews and collection editors. Developers can compose controls or draw custom visuals. Custom fields participate in the same value, binding, event and validation mechanisms as built-in fields. |
| UI-4 | Removing a control detaches it for reuse with its state intact. Clearing a container detaches its children. Explicit disposal releases resources and subscriptions. Hiding or disabling a control preserves its value. |
| UI-5 | Provide a compact Unity Editor-inspired default theme, global themes, reusable styles and individual overrides. A local override takes precedence over a reusable style, which takes precedence over the theme. |
| UI-6 | Default to horizontal property rows with labels on the left. Containers provide shared label alignment and width. A field can override either property independently. |

### Example of the intended C# experience

```csharp
var inspector = new VerticalLayout();
inspector.LabelWidth = 140;

var title = new StringField("Title");
title.Bind(project, p => p.Name);

var summary = new TextArea("Description");
summary.LabelPosition = LabelPosition.Top;
summary.Bind(project, p => p.Summary);

var poster = new FileField("Poster");
poster.Value = LoadPoster(project);
poster.OnChanged += PreviewPoster;

inspector.Add(title);
inspector.Add(summary);
inspector.Add(poster);
window.Add(inspector);
```

The tool supplies the project, window and poster callbacks. It can change how posters are stored without replacing the text controls.

## 2. Editing and history

| ID | Requirement |
| --- | --- |
| ED-1 | Support manual value access, change callbacks and optional two-way binding. Bound fields can also run developer callbacks. Ordinary C# models work without attributes or generated code. |
| ED-2 | With live binding, accepted edits update the model immediately. An optional edit session isolates a draft, including editable nested values and collections. Apply transfers changes to the model. Discard leaves the original values intact. The tool controls persistence separately. |
| ED-3 | Provide automatic history for framework-mediated edits, manual tracking and custom undoable commands. Undo and redo work with both live models and edit sessions. |
| ED-4 | Offer optional attributes and source generation for property change notifications and automatic tracking. Direct assignments to ordinary properties without notifications require explicit tracking or refresh. |
| ED-5 | Support built-in rules such as required fields, length limits and ranges, plus developer-defined synchronous and asynchronous validators. Surface validation feedback on the relevant field or record. |

## 3. Collections and selection

| ID | Requirement |
| --- | --- |
| COL-1 | Provide expandable collections by default, with developer-defined item templates. Tables, thumbnail grids and trees can present the same underlying records. Tools define how records map to tree nodes and thumbnails. |
| COL-2 | Each view independently supports customizable search, filtering, sorting and virtualization. Changing the view order leaves the source order intact. Recycling a visual must preserve edits and prevent state leaking into another row. |
| COL-3 | Allow independent selection, an optional shared selection model and manual selection events or commands. Selection follows records across views regardless of row order. |
| COL-4 | Multi-object editing exposes shared editable properties. Show a mixed state when values differ. Changing one shared property preserves all untouched values, including other mixed properties. |

## 4. Bulk edits

The default policy is **Atomic**. A developer can select a different policy. For a proposed change to 100 records where 3 fail validation, the outcomes are as follows.

| Policy | Required result |
| --- | --- |
| `Atomic` | Apply zero changes. Identify the three failures. If all records pass, apply the change to all 100. |
| `ValidOnly` | Update the 97 valid records and report the three skipped records and reasons. |
| `ConfirmPartial` | Show the proposed 97 updates and three failures before changing anything. Confirmation applies the valid changes. Cancellation changes nothing. |

Atomicity covers the model or draft being edited. A tool that writes files or invokes external services must define how it handles those side effects separately.

## 5. Files and persistence

| ID | Requirement |
| --- | --- |
| IO-1 | A unified file asset represents a path, bytes, stream or embedded resource. Expose available metadata and helpers for streams, bytes, text, images and typed JSON. Allow a referenced file to be embedded explicitly. |
| IO-2 | Allow developer-defined converters for custom formats alongside built-in conversions. Tools can choose the converter for a particular operation. |
| IO-3 | Provide path-based file operations and serialization helpers for text, binary data and JSON. Each tool decides when to read, copy, embed, reference or write an asset. |
| IO-4 | Offer an optional portable package containing named structured data and embedded assets. A tool can use its own packaging or plain files without depending on this module. |

## 6. Proposed behavior and open questions

These recommendations still need confirmation before they become API guarantees.

| Decision | Recommended starting point |
| --- | --- |
| What happens during asynchronous validation? | Capture the target records and proposed value. Wait for current results before committing. Ignore stale responses. Distinguish an unavailable check from invalid input and allow retry. |
| How should bulk undo work? | Record one history entry per committed operation, retaining each changed record's original value. Failed or cancelled operations add no entry. Restore prior values if an atomic update fails midway. |
| What if filtering hides a selected record? | Preserve selection by identity and disclose hidden targets before applying bulk changes. |
| Who owns detached controls? | A window disposes its attached controls on close. The caller owns detached controls until reattachment or disposal. Keep bindings active while detached. |
| How should draft files behave? | Stage replacement assets until explicit save. Discard releases temporary assets. Tools supply copy rules for mutable custom values. |
| How are converters and packages resolved? | Prefer an explicitly chosen converter. Report ambiguous matches. Prototype a versioned ZIP manifest and flag unresolved external references before portable export. |
| What protects project files? | Report failed writes without destroying the existing file. Reject package paths outside the chosen destination. Define overwrite behavior and import limits before shipping. |

## 7. Proposed first release

**First milestone.** Build a small portfolio editor using ordinary C# models. Include fixed containers, an expandable project list, a table, a bound inspector, a manual poster preview, basic validation, live undo and JSON save/reopen. Include nested values and a list in this milestone because flat fields alone cannot demonstrate structured editing.

**Second milestone.** Add draft sessions, asynchronous checks, shared selection, bulk policies, custom commands and the remaining collection views. Test virtualization with large collections and independent filters.

**Later milestones.** Exercise custom drawing and converters in a second tool, then deliver optional packaging and source generation. These capabilities remain in scope for the full framework.

**Deferred from the first release.** A visual form builder would shift layout ownership away from C# developers. Docking would conflict with fixed panels. A mandatory project format would restrict tools that already have a storage format.

### Assumptions to validate

- A developer can build a useful editor without Avalonia knowledge. Review the first sample for framework-specific setup leaking into tool code.
- The abstractions generalize beyond portfolio data. Build a second sample with nested quest objectives and a custom asset reader without modifying the core.
- Designers can work safely across views. Observe a designer filtering, editing mixed values and undoing a bulk change without inspecting JSON.

## 8. Acceptance scenarios

Run file tests on disposable copies. These are future verification criteria, not completed implementation tests.

| ID | Exercise | Pass condition |
| --- | --- | --- |
| A1 | Launch the same pure C# sample on Windows, macOS and Linux. | Each opens the editor and supports editing and reopening a record without XAML. |
| A2 | Using [settings.json](../../wing-2/settings.json) and [ascension.json](../../wing-2/ascension.json), edit `name`, `summary`, `systems` and `media.poster`. Save and reopen. | Edited values round-trip. Existing emblem geometry, palette, links, unrelated settings and project order remain semantically unchanged. |
| A3 | Create a project, choose an image and save it with the sample tool's relative-path policy. | The project appears once in the project index after reopening. The stored poster resolves to the chosen image. |
| A4 | Move a bound field between containers, hide it, disable it, restore it and dispose of it. | Its value survives reuse. Local label overrides win. Disposal ends callbacks and releases subscriptions. |
| A5 | Edit nested values in a draft and discard. Repeat with Apply. Then edit live with undo and redo. | Discard preserves the original. Apply updates it. Live history works independently. No implicit disk writes occur. |
| A6 | Sort a table, filter a grid and edit a record shared with a list and tree. Scroll it offscreen and back. | Views show the same edited data with independent ordering and filters. Recycled rows display the correct values and selection. |
| A7 | Run all three policies with 100 selected records, mixed original values and three failures. Repeat with all valid. | Counts match section 4. Cancellation leaves all originals intact. Unrelated properties never change. |
| A8 | Read a custom asset from disk and from an embedded package using a developer converter. Reopen the package after moving it away from the original files. | Embedded content remains readable. The same tool can export plain files with packaging disabled. |
| A9 | Run the same editing workflow with ordinary models and then with generated observable properties. | Framework edits support history in both runs. Explicitly tracked changes work without generation. Generated properties additionally report direct assignments. |

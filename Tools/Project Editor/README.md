# Wing-2 Project Editor

Open **Launch.cmd** on Windows with the .NET 10 SDK and Edge WebView2 Runtime installed. The launcher builds the Release configuration. After the first build you can also open `App/bin/Release/net10.0-windows/ProjectEditor.exe` directly. Keep it in the repository with the bundled EditorKit package and the website. NuGet restores the WebView2 SDK and transitive dependencies on first build.

The editor uses EditorKit 0.1.0 history, a Windows Forms host and custom web controls. The embedded site runs on a separate virtual origin inside WebView2. It needs no web server or public port. Only the portfolio files are needed for deployment, including the existing shared font and Three.js resources under `assets/journey-v2`.

## Working with a draft

- Pick a project or settings group on the left. Use the arrows in Projects and Showcase independently. Feature and Unfeature are in the project inspector. Rename file changes the JSON filename and both lists. Name changes the displayed title.
- Select a viewport to change the embedded page dimensions. Pick element lets you select text or projects from the page. Turn it off to interact normally. External links ask before opening outside the preview.
- Import images and videos under Assets or drop them onto the editor. Choose staged files from Gameplay and Emblem. Video codec support depends on WebView2 and the visitor's browser. Use passive standalone SVGs. A selected SVG takes precedence over polygons.
- Click a polygon to select it, drag its handles or enter coordinates, and choose a palette swatch. A drag is one undo step. The reset arrows in settings restore the original values in `App/defaults.json`.
- Use Ctrl+S, Ctrl+Z and Ctrl+Y with the editor focused. Save validates the draft, applies file changes, then reloads and clears history. Discard returns to the last loaded state and drops staged imports. Reload disk replaces the draft with the current files.
- If a file changed outside the editor, Save stops. Preserve the external version separately and restore the original before retrying, or copy out any draft edits you need before using Reload disk. There is no automatic merge.
- The editor stages replacements in a temporary folder under the repository root and rolls them back on write errors. A process or power failure during replacement can leave a partial save. Keep backups and inspect any remaining `.save-*` directory before retrying.

## Checks

From this directory in PowerShell, run

```powershell
dotnet run --project Tests/Persistence.csproj
dotnet run --configuration Release --project App/ProjectEditor.csproj -- --smoke
```

The persistence harness uses a temporary copy of the root site. The WebView2 smoke test runs with Save disabled and closes automatically. It uses the configured project catalog and the Driftwake media fixtures. From the repository root, run `node tests/wing-2.browser.mjs` with Playwright and Chrome installed for responsive site checks.

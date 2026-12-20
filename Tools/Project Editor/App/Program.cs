using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class Workspace : Form
{
    const string Editor = "https://editor.invalid/index.html";
    readonly WebView2 web = new() { Dock = DockStyle.Fill };
    readonly EditorKit.History history = new();
    readonly Portfolio portfolio;
    readonly string root;
    JsonObject draft = new(), baseline = new();
    readonly bool smoke;
    CoreWebView2 Browser => web.CoreWebView2;

    [STAThread]
    static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        using var window = new Workspace(args.Contains("--smoke"));
        Application.Run(window);
        return Environment.ExitCode;
    }

    Workspace(bool smoke)
    {
        this.smoke = smoke;
        Text = "Wing-2  /  Project Editor";
        MinimumSize = new(1000, 650);
        Size = new(1540, 940);
        BackColor = Color.FromArgb(32,33,36);
        Controls.Add(web);
        var location = new DirectoryInfo(AppContext.BaseDirectory);
        while (location.Parent != null && !File.Exists(Path.Combine(location.FullName,"PROJECT_EDITOR_SPEC.md")))
            location = location.Parent;
        root = Path.GetFullPath("../../wing-2", location.FullName);
        portfolio = new Portfolio(root);
        Shown += Start;
        FormClosing += (_, e) => e.Cancel = !smoke && history.HasChanges &&
            MessageBox.Show(this, "Discard unsaved edits and staged imports?", Text, MessageBoxButtons.YesNo) != DialogResult.Yes;
        FormClosed += (_, _) => portfolio.Discard();
    }

    async void Start(object? sender, EventArgs args)
    {
        try
        {
            Reload();
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Wing2Editor");
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, profile));
            Browser.Settings.AreBrowserAcceleratorKeysEnabled = false;
            Browser.Settings.AreDefaultContextMenusEnabled = false;
            Browser.SetVirtualHostNameToFolderMapping("editor.invalid", Path.Combine(AppContext.BaseDirectory,"ui"),
                CoreWebView2HostResourceAccessKind.Deny);
            Browser.NavigationStarting += (_, e) => e.Cancel = e.Uri != Editor;
            Browser.FrameNavigationStarting += (_, e) => e.Cancel = !e.Uri.StartsWith("https://preview.invalid/wing-2/index.html") && e.Uri != "about:blank";
            Browser.NewWindowRequested += (_, e) => e.Handled = true;
            Browser.AddWebResourceRequestedFilter("https://preview.invalid/*", CoreWebView2WebResourceContext.All,
                CoreWebView2WebResourceRequestSourceKinds.All);
            Browser.WebResourceRequested += Serve;
            Browser.WebMessageReceived += Message;
            Browser.Navigate(Editor);
        }
        catch (Exception ex)
        {
            if (smoke) Console.Error.WriteLine(ex);
            else MessageBox.Show(this, ex.Message, "Cannot open portfolio");
            Environment.ExitCode = 1;
            Close();
        }
    }

    void Reload()
    {
        baseline = draft = portfolio.Load();
        history.Clear();
        history.MarkSaved();
    }

    // Merge a single focus session into one command while streaming each edit to the preview.
    sealed class Revision(JsonObject value)
    {
        public JsonObject Value = value;
    }
    Revision? current;
    string? session;
    void Change(JsonObject next, string? token = null)
    {
        if (token != null && token == session && current != null)
        {
            current.Value = draft = next;
            return;
        }
        var previous = draft;
        var revision = new Revision(next);
        current = revision;
        session = token;
        history.Execute(() => draft = revision.Value, () => draft = previous);
    }

    void Import(IEnumerable<string> paths)
    {
        var next = draft.DeepClone().AsObject();
        var assets = next["assets"]!.AsObject();
        string? last = null;
        foreach (var path in paths)
        {
            var name = Regex.Replace(Path.GetFileNameWithoutExtension(path), @"[^a-zA-Z0-9_-]+", "-");
            var extension = Path.GetExtension(path).ToLowerInvariant();
            last = $"assets/{name}{extension}";
            for (int n = 2; assets.Any(p => p.Key.Equals(last, StringComparison.OrdinalIgnoreCase)); n++)
                last = $"assets/{name}-{n}{extension}";
            assets[last] = portfolio.Stage(path);
        }
        if (last == null) return;
        Change(next);
        Send(asset:last);
    }

    async void Message(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Editor) return;
        try
        {
            var request = JsonNode.Parse(e.TryGetWebMessageAsString())!;
            if ((string?)request["action"] != "edit") session = null;
            switch ((string?)request["action"])
            {
                case "start": Send(initial:true); return;
                case "edit": Change(request["draft"]!.AsObject(), (string?)request["session"]); Send(ack:true); return;
                case "undo": history.Undo(); break;
                case "redo": history.Redo(); break;
                case "discard":
                    portfolio.Discard();
                    draft = baseline;
                    history.Clear();
                    history.MarkSaved();
                    break;
                case "reload": Reload(); break;
                case "save" when !smoke:
                    portfolio.Save(draft);
                    Reload();
                    Send(message:"Saved to wing-2");
                    return;
                case "drop":
                    Import(e.AdditionalObjects.OfType<CoreWebView2File>().Select(file => file.Path));
                    return;
                case "import":
                    // Leave the WebView2 callback before starting the modal file picker.
                    await Task.Yield();
                    using (var dialog = new OpenFileDialog { Multiselect = true,
                        Filter = "Images and video|*.jpg;*.jpeg;*.png;*.gif;*.webp;*.avif;*.svg;*.webm;*.mp4;*.mov" })
                        if (dialog.ShowDialog(this) == DialogResult.OK) Import(dialog.FileNames);
                    return;
                case "link" when !smoke:
                    if (Uri.TryCreate((string?)request["href"], UriKind.Absolute, out var uri)
                        && uri.Scheme is "https" or "http" or "mailto" && uri.Host.Length > 0)
                    {
                        await Task.Yield();
                        if (MessageBox.Show(this, $"Open this link outside the editor?\n{uri.AbsoluteUri}",
                            Text, MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2) == DialogResult.Yes)
                            System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
                    }
                    return;
                case "smoke" when smoke:
                    Environment.ExitCode = request["ok"]!.GetValue<bool>() ? 0 : 2;
                    if (Environment.GetEnvironmentVariable("EDITOR_CAPTURE") == "1")
                    {
                        await Task.Delay(1200);
                        using var capture = File.Create(Path.Combine(AppContext.BaseDirectory,"workspace.png"));
                        await Browser.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,capture);
                    }
                    BeginInvoke(Close);
                    return;
                case "fixtures" when smoke:
                    var fixture = Path.Combine(root,"..","projects","Driftwake");
                    Import([Path.Combine(fixture,"preview.webm"),Path.Combine(fixture,"thumbnail.png")]);
                    return;
                default: return;
            }
            Send();
        }
        catch (Exception ex) { Send(error:ex.Message); }
    }

    void Send(bool initial=false, bool ack=false, string? error=null, string? message=null, string? asset=null)
    {
        Browser.PostWebMessageAsString(JsonSerializer.Serialize(new {
            draft = ack ? null : draft, dirty = history.HasChanges, undo = history.CanUndo, redo = history.CanRedo,
            defaults = initial ? JsonNode.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"defaults.json"))) : null,
            error, message, asset, smoke = initial && smoke
        }));
    }

    // Only serve the current document, known static resources and opaque asset IDs.
    // The preview frame has no access to editor files or the host command channel.
    void Serve(object? sender, CoreWebView2WebResourceRequestedEventArgs e)
    {
        const string headers = "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n";
        try
        {
            var path = new Uri(e.Request.Uri).AbsolutePath;
            var name = path.StartsWith("/wing-2/") ? path[8..] : "";
            var json = name == "settings.json" ? draft["settings"] : draft["projects"]?[name];
            Stream stream;
            if (json != null) stream = new MemoryStream(JsonSerializer.SerializeToUtf8Bytes(json));
            else if (draft["assets"]?[name] is JsonNode id)
                stream = new FileStream(portfolio.Resolve(id.GetValue<string>()), FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            else if (name == "index.html")
            {
                var html = File.ReadAllText(Path.Combine(root, name));
                var bridge = File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"ui","bridge.js"));
                stream = new MemoryStream(System.Text.Encoding.UTF8.GetBytes(html.Replace("</body>", $"<script>{bridge}</script></body>")));
            }
            else if (name == "raleway-variable.woff2" || Regex.IsMatch(name, @"^[\w-]+\.(js|css)$"))
                stream = File.OpenRead(Path.Combine(root, name));
            else if (path is "/assets/journey-v2/fonts/raleway.woff2" or "/assets/journey-v2/vendor/three.module.js" or "/assets/journey-v2/vendor/three.core.js")
                stream = File.OpenRead(Path.Combine(root, "..", path[1..]));
            else throw new FileNotFoundException();

            string mime = Path.GetExtension(path).ToLowerInvariant() switch {
                ".html" => "text/html; charset=utf-8", ".js" => "text/javascript; charset=utf-8",
                ".css" => "text/css", ".json" => "application/json", ".woff2" => "font/woff2",
                ".mp4" => "video/mp4", ".webm" => "video/webm", ".mov" => "video/quicktime",
                ".svg" => "image/svg+xml", ".jpg" or ".jpeg" => "image/jpeg",
                var ext => "image/" + ext[1..]
            };
            var extra = $"Content-Type: {mime}\r\nAccept-Ranges: bytes\r\n";
            if (name == "index.html")
                extra += "Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'\r\n";
            if (e.Request.Headers.Contains("Range") &&
                Regex.Match(e.Request.Headers.GetHeader("Range"), @"^bytes=(\d+)-(\d*)$") is { Success:true } range &&
                long.TryParse(range.Groups[1].Value, out long offset) && offset < stream.Length)
            {
                long total = stream.Length;
                long end = long.TryParse(range.Groups[2].Value, out long requestedEnd)
                    ? Math.Min(requestedEnd, total - 1) : total - 1;
                if (end < offset)
                {
                    stream.Dispose();
                    e.Response = Browser.Environment.CreateWebResourceResponse(null, 416, "Range Not Satisfiable", headers + $"Content-Range: bytes */{total}");
                    return;
                }
                var body = new MediaRangeStream(stream, offset, end - offset + 1);
                extra += $"Content-Range: bytes {offset}-{end}/{total}\r\n";
                e.Response = Browser.Environment.CreateWebResourceResponse(body, 206, "Partial Content", headers + extra + $"Content-Length: {body.Length}");
            }
            else e.Response = Browser.Environment.CreateWebResourceResponse(stream, 200, "OK", headers + extra + $"Content-Length: {stream.Length}");
        }
        catch { e.Response = Browser.Environment.CreateWebResourceResponse(null,404,"Not Found",headers); }
    }
}



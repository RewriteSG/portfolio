using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;

internal sealed class Portfolio(string root)
{
    readonly string folder = Path.GetFullPath(root);
    readonly Dictionary<string, string> sources = new();
    readonly Dictionary<string, string> hashes = new();
    readonly Dictionary<string, string> originalAssets = new();
    readonly List<string> staged = [];
    static readonly string[] fixedArt = ["square.svg", "wing.svg", "dust.svg", "gun.svg"];
    const string media = @"^(assets/)?[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov)\z";
    static bool IsMedia(string path) => Regex.IsMatch(path, media, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    static void Require(bool valid, string message)
    {
        if (!valid) throw new InvalidDataException(message);
    }

    // Only managed leaf names reach file operations. Never traverse a junction into another tree.
    string FilePath(string name)
    {
        Require(name is "settings.json" or "index.html" || IsMedia(name) ||
            Regex.IsMatch(name, @"^[A-Za-z0-9_-]+\.json\z"), $"Unsupported portfolio filename: {name}");
        Require(!Regex.IsMatch(Path.GetFileNameWithoutExtension(name), "^(con|prn|aux|nul|com[0-9]|lpt[0-9])$", RegexOptions.IgnoreCase),
            $"Reserved device name: {name}");
        var path = folder;
        foreach (var part in name.Split('/'))
        {
            path = Path.Combine(path, part);
            Require(new FileInfo(path).LinkTarget == null && new DirectoryInfo(path).LinkTarget == null,
                $"Links are not supported: {path}");
        }
        return path;
    }

    static string Hash(string path)
    {
        using var file = File.OpenRead(path);
        return Convert.ToHexString(SHA256.HashData(file));
    }

    public JsonObject Load()
    {
        var nextHashes = new Dictionary<string, string>();
        var nextSources = new Dictionary<string, string>();
        var assets = new JsonObject();
        var projects = new JsonObject();

        JsonObject Read(string name)
        {
            var data = File.ReadAllBytes(FilePath(name));
            nextHashes.Add(name, Convert.ToHexString(SHA256.HashData(data)));
            return JsonNode.Parse(data)!.AsObject();
        }

        var settings = Read("settings.json");
        nextHashes["index.html"] = Hash(FilePath("index.html"));
        foreach (var project in settings["projects"]!.AsArray())
        {
            var name = project!.GetValue<string>();
            Require(name.EndsWith(".json") && name != "settings.json", $"Invalid project: {name}");
            projects.Add(name, Read(name));
        }
        foreach (var prefix in new[] { "", "assets/" })
        {
            var dir = Path.GetDirectoryName(FilePath(prefix + "placeholder.png"))!;
            if (!Directory.Exists(dir)) continue;
            foreach (var file in Directory.EnumerateFiles(dir))
            {
                var name = prefix + Path.GetFileName(file);
                if (!IsMedia(name)) continue;
                var id = Guid.NewGuid().ToString("N");
                nextSources[id] = FilePath(name);
                nextHashes[name] = Hash(file);
                assets[name] = id;
            }
        }

        Discard();
        originalAssets.Clear();
        hashes.Clear();
        sources.Clear();
        foreach (var (path, id) in assets) originalAssets[path] = id!.GetValue<string>();
        foreach (var pair in nextHashes) hashes.Add(pair.Key, pair.Value);
        foreach (var pair in nextSources) sources.Add(pair.Key, pair.Value);
        return new() { ["settings"] = settings, ["projects"] = projects, ["assets"] = assets };
    }

    public string Resolve(string id) => sources.TryGetValue(id, out var path)
        ? path : throw new InvalidDataException("Unknown asset. Import the file again.");

    public string Stage(string absolutePath)
    {
        var ext = Path.GetExtension(absolutePath).ToLowerInvariant();
        Require(Path.IsPathFullyQualified(absolutePath) && IsMedia("file" + ext), "Select a local image or video.");
        var id = Guid.NewGuid().ToString("N");
        var copy = Path.Combine(Path.GetTempPath(), id + ext);
        try
        {
            File.Copy(absolutePath, copy);
            File.SetAttributes(copy, FileAttributes.Normal);
            if (ext == ".svg") CheckSvg(copy);
            sources.Add(id, copy);
            staged.Add(id);
            return id;
        }
        catch
        {
            File.Delete(copy);
            throw;
        }
    }

    // Restrict imported SVGs to passive vector art, including when opened directly.
    static void CheckSvg(string path)
    {
        using var reader = XmlReader.Create(path, new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, MaxCharactersInDocument = 10_000_000 });
        var doc = XDocument.Load(reader);
        Require(doc.Root?.Name == XName.Get("svg", "http://www.w3.org/2000/svg") &&
            !doc.DescendantNodes().OfType<XProcessingInstruction>().Any(), "Select a standalone SVG.");
        foreach (var element in doc.Descendants())
        {
            Require(element.Name.Namespace == doc.Root!.Name.Namespace &&
                !Regex.IsMatch(element.Name.LocalName, "^(script|foreignObject|iframe|a|animate.*|set|discard|handler|listener)$", RegexOptions.IgnoreCase),
                $"Unsupported active SVG element: {element.Name}");
            foreach (var attr in element.Attributes())
                Require(!attr.Name.LocalName.StartsWith("on", StringComparison.OrdinalIgnoreCase) &&
                    (attr.Name.LocalName != "href" || attr.Value.StartsWith('#')), $"Unsupported SVG attribute: {attr.Name}");
        }
    }

    public void Discard()
    {
        foreach (var id in staged)
        {
            try { File.Delete(sources[id]); }
            catch (IOException) { /* A video may still be open in WebView2. */ }
            sources.Remove(id);
        }
        staged.Clear();
    }

    static void Links(JsonObject links)
    {
        foreach (var (key, value) in links)
        {
            string url = value!.GetValue<string>();
            Require(!string.IsNullOrWhiteSpace(key) && (url == "" ||
                Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https" or "mailto" &&
                !string.IsNullOrWhiteSpace(uri.Host)), $"Enter a valid URL or mailto: address for {key}, or clear it.");
        }
    }

    static void Validate(JsonObject settings, JsonObject projects, JsonObject assets)
    {
        string[] Order(string field) => settings[field]!.AsArray().Select(n => n!.GetValue<string>()).ToArray();
        var order = Order("projects");
        var featured = Order("featured");
        Require(order.Length == projects.Count && order.All(projects.ContainsKey) &&
            order.Distinct(StringComparer.OrdinalIgnoreCase).Count() == order.Length,
            "Project files must be unique and listed once in Projects.");
        Require(featured.All(projects.ContainsKey) && featured.Distinct().Count() == featured.Length,
            "Showcase must contain unique existing projects.");
        Links(settings["contacts"]!.AsObject());
        foreach (var (file, game) in projects)
        {
            Require(file.EndsWith(".json", StringComparison.Ordinal) && !file.Equals("settings.json", StringComparison.OrdinalIgnoreCase)
                && !string.IsNullOrWhiteSpace(game!["name"]?.GetValue<string>()), $"Check project filename and title: {file}");
            Links(game!["links"]!.AsObject());
            var palette = game["palette"]!.AsArray();
            Require(palette.Count >= 2 && palette.All(c => Regex.IsMatch(c!.ToString(), "^#[a-fA-F0-9]{6}$")),
                $"{file}: enter at least two #RRGGBB colors.");
            void Reference(JsonNode? field, string kind, string extensions)
            {
                var path = field?.GetValue<string>() ?? "";
                Require(path == "" || assets.ContainsKey(path) && Regex.IsMatch(path, extensions, RegexOptions.IgnoreCase),
                    $"{file}: select a valid {kind} asset or clear {path}.");
            }
            Reference(game["media"]!["src"], "gameplay", media);
            Reference(game["media"]!["poster"], "poster", @"\.(png|jpe?g|webp|gif|avif|svg)$");
            if (game["emblem"] == null) continue;
            Reference(game["emblem"]!["svg"], "emblem", @"\.svg$");
            foreach (var shape in game["emblem"]!["shapes"]?.AsArray() ?? [])
            {
                var count = shape!["type"]!.ToString() switch { "triangle" => 6, "quad" or "quadrilateral" => 8, _ => -1 };
                var color = shape["color"]!.GetValue<int>();
                var points = shape["points"]!.AsArray();
                Require(color >= 0 && color < palette.Count && points.Count == count &&
                    points.All(p => p!.GetValue<double>() is >= 0 and <= 100),
                    $"{file}: check emblem palette indices and point coordinates (0–100).");
            }
        }
        var cfg = settings["encounters"]!;
        var pause = cfg["pauseMs"]!.AsArray();
        Require(pause.Count == 2 && pause[0]!.GetValue<double>() <= pause[1]!.GetValue<double>(),
            "Encounter pause needs a minimum and maximum delay, in that order.");
        foreach (var (name, wave) in cfg["waves"]!.AsObject())
            Require(!string.IsNullOrWhiteSpace(name) && wave!.AsArray().All(enemy => cfg["enemies"]![enemy!.ToString()] != null),
                $"Check wave name and enemy types in {name}.");
        foreach (var (name, color) in settings["appearance"]!["colors"]!.AsObject())
            Require(Regex.IsMatch(color!.ToString(), "^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$"), $"Enter a valid hex color for {name}.");
        Require(Regex.IsMatch(settings["appearance"]!["typography"]!["fontFamily"]!.ToString(),
            @"^[\w\s,'""-]+$", RegexOptions.ECMAScript), "Enter font names separated by commas.");

        static void Numbers(JsonNode? node, string path)
        {
            if (node is JsonObject obj)
                foreach (var (key, child) in obj) Numbers(child, path + "." + key);
            else if (node is JsonArray array)
                foreach (var child in array) Numbers(child, path);
            else
            {
                Require(node != null, $"Enter a value for {path}.");
                if (node!.GetValueKind() != JsonValueKind.Number) return;
                var number = node.GetValue<double>();
                var max = path switch
                {
                    "audio.volume" => .12,
                    "smoke.opacity" or "encounters.flash" or "encounters.slowMotion" => 1,
                    "encounters.particles" => 1000,
                    _ when path.EndsWith(".spawn") => 1,
                    "visuals.voxelSize" => 96,
                    "visuals.posterLevels" => 12,
                    _ when path.EndsWith(".pellets") => 100,
                    _ => 86400000
                };
                var min = path switch
                {
                    "visuals.voxelSize" => 12,
                    "visuals.posterLevels" => 2,
                    "encounters.hero.speed" or "encounters.hero.size" => .001,
                    "animation.floatPeriodMs" or "smoke.lifetimeMs" or "encounters.hero.shots" => 1,
                    _ when path.StartsWith("appearance.") => .001,
                    _ => 0
                };
                Require(number >= min && number <= max, $"{path} must be between {min} and {max}.");
                if (path is "encounters.particles" or "encounters.hero.shots" or "encounters.hero.health" || path.EndsWith(".pellets"))
                    Require(number == Math.Truncate(number), $"Enter a whole number for {path}.");
            }
        }
        foreach (var (key, value) in settings) Numbers(value, key);
    }

    string Metadata(JsonNode copy)
    {
        var html = File.ReadAllText(FilePath("index.html"));
        void Replace(string start, string end, JsonNode? value)
        {
            var i = html.IndexOf(start, StringComparison.Ordinal);
            var j = html.IndexOf(end, i + start.Length, StringComparison.Ordinal);
            Require(i >= 0 && j >= 0, $"Missing {start} in index.html. Restore the wing-2 template.");
            html = html[..(i + start.Length)] + System.Net.WebUtility.HtmlEncode(value!.GetValue<string>()) + html[j..];
        }
        Replace("<title>", "</title>", copy["metadata"]!["title"]);
        Replace("<meta name=\"description\" content=\"", "\"", copy["metadata"]!["description"]);
        Replace("<noscript>", "</noscript>", copy["messages"]!["noScript"]);
        return html;
    }

    public void Save(JsonObject draft)
    {
        var settings = draft["settings"]!.AsObject();
        var projects = draft["projects"]!.AsObject();
        var assets = draft["assets"]!.AsObject();
        Validate(settings, projects, assets);
        var outputs = new Dictionary<string, Action<string>?>(StringComparer.OrdinalIgnoreCase);
        var options = new JsonSerializerOptions { WriteIndented = true };
        void Json(string name, JsonNode node)
        {
            if (hashes.ContainsKey(name) && JsonNode.DeepEquals(node, JsonNode.Parse(File.ReadAllBytes(FilePath(name))))) return;
            var text = node.ToJsonString(options) + "\n";
            outputs.Add(name, dest => File.WriteAllText(dest, text));
        }
        foreach (var (name, source) in assets)
        {
            var id = source!.GetValue<string>();
            if (originalAssets.GetValueOrDefault(name) == id) continue;
            var path = Resolve(id);
            Require(IsMedia(name) && name.StartsWith("assets/", StringComparison.Ordinal) &&
                Path.GetExtension(path).Equals(Path.GetExtension(name), StringComparison.OrdinalIgnoreCase),
                $"Use assets/filename with the original file extension for {name}.");
            outputs.Add(name, dest => File.Copy(path, dest));
        }
        foreach (var name in fixedArt)
            Require(originalAssets.GetValueOrDefault(name) == assets[name]?.ToString(), $"{name} is required by the website.");
        foreach (var (name, game) in projects) Json(name, game!);
        var html = Metadata(settings["copy"]!);
        if (html != File.ReadAllText(FilePath("index.html")))
            outputs.Add("index.html", dest => File.WriteAllText(dest, html));
        Json("settings.json", settings);
        foreach (var name in hashes.Keys)
            if (name != "index.html" && !projects.ContainsKey(name) && !assets.ContainsKey(name) && name != "settings.json")
                outputs.Add(name, null);
        Commit(outputs);
    }

    void Commit(Dictionary<string, Action<string>?> outputs)
    {
        void Verify(string name)
        {
            string path = FilePath(name);
            Require(hashes.TryGetValue(name, out var expected)
                ? File.Exists(path) && Hash(path) == expected
                : !File.Exists(path) && !Directory.Exists(path),
                $"{name} changed on disk. Copy your draft edits before reloading, or restore the original file and retry.");
        }

        // Materialize every output before replacing originals, even when two assets trade names.
        var work = Directory.CreateDirectory(Path.Combine(folder, ".save-" + Guid.NewGuid().ToString("N")));
        var applied = new Stack<Action>();
        bool cleanup = true;
        try
        {
            var pending = new Dictionary<string, string>();
            foreach (var (name, write) in outputs)
            {
                FilePath(name);
                var tmp = Path.Combine(work.FullName, pending.Count + ".new");
                write?.Invoke(tmp);
                pending.Add(name, tmp);
            }
            foreach (var name in hashes.Keys.Union(outputs.Keys)) Verify(name);
            foreach (var (name, tmp) in pending)
            {
                var path = FilePath(name);
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                if (hashes.ContainsKey(name))
                {
                    var backup = Path.Combine(work.FullName, name.Replace('/', '!'));
                    File.Move(path, backup);
                    applied.Push(() => File.Move(backup, path));
                }
                if (outputs[name] != null)
                {
                    File.Move(tmp, path);
                    applied.Push(() => File.Delete(path));
                }
            }
        }
        catch (Exception failure)
        {
            var errors = new List<Exception> { failure };
            while (applied.TryPop(out var rollback))
            {
                try { rollback(); }
                catch (Exception error) { errors.Add(error); }
            }
            if (errors.Count > 1)
            {
                cleanup = false;
                throw new AggregateException($"Restore files from {work.FullName} before retrying.", errors);
            }
            throw;
        }
        finally
        {
            if (cleanup)
            {
                try { work.Delete(true); }
                catch (Exception error) when (error is IOException or UnauthorizedAccessException)
                {
                    // Keep any remaining recovery files. The site is already committed or rolled back.
                }
            }
        }
    }
}



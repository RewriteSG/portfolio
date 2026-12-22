using System.Text.Json.Nodes;

var source = Path.GetFullPath("../../../../../..",AppContext.BaseDirectory);
var temp = Directory.CreateTempSubdirectory("portfolio-test-");
string FileAt(string path) => Path.Combine(temp.FullName,path);
var document = new Portfolio(temp.FullName);
static void Check(bool passed, string message)
{
    if (!passed) throw new Exception(message);
}
try
{
    foreach (var path in Directory.GetFiles(source))
        File.Copy(path,FileAt(Path.GetFileName(path)));
    Directory.CreateDirectory(FileAt("assets"));
    foreach (var path in Directory.GetFiles(Path.Combine(source,"assets")))
        File.Copy(path,FileAt(Path.Combine("assets",Path.GetFileName(path))));
    var draft = document.Load();
    var settings = draft["settings"]!;
    var original = File.ReadAllText(FileAt("settings.json"));
    var game = draft["projects"]!["squarefall.json"]!.DeepClone();
    draft["projects"]!["sample.json"] = game;
    settings["projects"]!.AsArray().Insert(1,"sample.json");
    settings["featured"]!.AsArray().Insert(0,"sample.json");
    settings["copy"]!["metadata"]!["title"] = "<Test & preview>";
    foreach (var file in new[]{"preview.webm","thumbnail.png","square.svg"})
    {
        string path = file == "square.svg" ? FileAt(file) : Path.Combine(source,"projects","Driftwake",file);
        draft["assets"]!["assets/"+file] = document.Stage(path);
        Check(!File.Exists(FileAt("assets/"+file)),"Import wrote through");
    }
    game["name"] = "Sample";
    game["media"]!["src"] = "assets/preview.webm";
    game["media"]!["poster"] = "assets/thumbnail.png";
    game["emblem"]!["svg"] = "assets/square.svg";
    game["links"]!["Play"] = "javascript:bad";
    try { document.Save(draft); throw new Exception("Accepted invalid link"); }
    catch (InvalidDataException) {}
    game["links"]!["Play"] = "https://example.org/";
    using (var held = File.Open(FileAt("settings.json"),FileMode.Open,FileAccess.Read,FileShare.Read))
    {
        try { document.Save(draft); throw new Exception("Replaced locked settings"); }
        catch (IOException) {}
    }
    Check(!File.Exists(FileAt("sample.json")) && File.ReadAllText(FileAt("settings.json")) == original,"Rollback failed");
    document.Save(draft);
    draft = document.Load();
    Check(JsonNode.DeepEquals(draft["projects"]!["sample.json"],game),"Project did not round trip");
    Check(JsonNode.DeepEquals(draft["settings"],settings),"Settings did not round trip");
    Check(File.ReadAllText(FileAt("index.html")).Contains("&lt;Test &amp; preview&gt;"),"Metadata escaping");
    draft["assets"]!["assets/renamed.webm"] = draft["assets"]!["assets/preview.webm"]!.DeepClone();
    draft["assets"]!.AsObject().Remove("assets/preview.webm");
    draft["projects"]!["sample.json"]!["media"]!["src"] = "assets/renamed.webm";
    document.Save(draft);
    draft = document.Load();
    Check(File.Exists(FileAt("assets/renamed.webm")) && !File.Exists(FileAt("assets/preview.webm")),"Rename failed");
    File.AppendAllText(FileAt("sample.json")," ");
    draft["projects"]!["sample.json"]!["name"] = "Conflict";
    try { document.Save(draft); throw new Exception("Missed external edit"); }
    catch (InvalidDataException ex) when (ex.Message.Contains("changed on disk")) {}
    Console.WriteLine("Persistence checks passed.");
}
finally
{
    document.Discard();
    temp.Delete(true);
}

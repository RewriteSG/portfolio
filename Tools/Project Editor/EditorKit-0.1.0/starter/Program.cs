using EditorKit;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args) => Desktop.Run(CreateWindow, args);

    private static EditorWindow CreateWindow()
    {
        var history = new History();
        var inspector = new Stack { LabelWidth = 120 };
        string title = "Example";
        var titleField = new StringField("Title");
        titleField.ValidateWith(Rules.Required);
        titleField.Bind(() => title, value => title = value, history);
        var status = new Caption("Edit the title, then undo or redo.");
        titleField.OnChanged += value => status.Text = $"Saved in memory: {value}";
        history.Changed += () => status.Text = $"Current value: {title}";
        var buttons = new Stack(horizontal: true);
        buttons.Add(new ActionButton("Undo", history.Undo), new ActionButton("Redo", history.Redo));
        inspector.Add(titleField, buttons, status);
        return new EditorWindow("My editor", new Section(inspector));
    }
}

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Runtime.InteropServices.JavaScript;
using System.Text.Json;
using System.Threading.Tasks;

internal static class __CotgDebug
{
    static readonly HashSet<int> Breakpoints = new() { /*BREAKPOINTS*/ };
    static int checkpoints;

    static string Display(object? value, int depth = 0)
    {
        if (value is null) return "null";
        if (value is string text) return JsonSerializer.Serialize(text.Length > 200 ? text[..200] + "..." : text);
        if (value is char character) return JsonSerializer.Serialize(character.ToString());
        if (value is bool boolean) return boolean ? "true" : "false";
        if (value.GetType().IsPrimitive || value is decimal)
            return Convert.ToString(value, CultureInfo.InvariantCulture) ?? "";
        if (value is Array array && array.Rank == 1 && depth < 2)
        {
            int first = array.GetLowerBound(0), count = Math.Min(12, array.Length);
            return "[" + string.Join(", ", Enumerable.Range(first, count).Select(i => Display(array.GetValue(i), depth + 1)))
                + (array.Length > count ? ", ..." : "") + "]";
        }
        return "[" + value.GetType().Name + "]";
    }

    public static async Task Hit(int line, int column, string[] names, object?[] values)
    {
        var host = JSHost.GlobalThis;
        if (++checkpoints % 128 == 0) await Task.Delay(1);
        int mode = host.GetPropertyAsInt32("__cotgDebugMode");
        if (mode == 0 && !Breakpoints.Contains(line)) return;
        int resume = host.GetPropertyAsInt32("__cotgDebugResume");
        host.SetProperty("__cotgDebugSnapshot", JsonSerializer.Serialize(new {
            line, column, variables = names.Select((name, i) => {
                string value = Display(values[i]);
                return new { name, value = value[..Math.Min(600, value.Length)] };
            })
        }));
        while (host.GetPropertyAsInt32("__cotgDebugResume") == resume) await Task.Delay(5);
    }
}

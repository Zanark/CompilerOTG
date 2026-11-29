# Highlighted guided tutorial

Open **Help (?) → Start guided tutorial**, or press **Ctrl/Cmd + Shift + P**
and search **Guided tutorial**. It is opt-in and replayable, never an automatic
first-visit takeover.

The square glass card explains one highlighted real control at a time.
**Next / Back** move through steps; **More** continues a longer explanation
when the available space needs smaller detail pages. The **chapter selector**
jumps directly to a topic. **Close**, **Escape**, or **Finish** returns to the
previous workspace layout. Left/Right arrows navigate while outside the chapter
selector; Tab/Shift+Tab stay within the tutorial controls.

## What it covers

| Chapter | Guided topics |
|---|---|
| Start here | Safety, navigation and replay |
| Write and copy | Language, independent tabs, suggestions, formatting and full-source copy |
| Run and debug | Supplied stdin, actual Run, console, breakpoints and qualified debugger boundaries |
| DSA library | Roadmap filters, Helper, Example, Learn, complete code and intentional insertion |
| Practice and DSA | Cases, benchmark, differential execution, seeded input, native literals, traces, decision guide, comparison, snippets and quick access |
| Inspect and transform | Regex, output diff, bits, Unicode, combinatorics, graph data, JSON Pointer, digests, tables and complexity budgets |
| Everyday developer tools | Markdown, HTTP recipes, codecs, timezones, cron, untrusted JWT claims, contrast, JSONL, SemVer and CIDR |
| Make it yours | Existing themes, command discovery and trying a tool deliberately |

Every Practice tool has its own highlighted launcher and actionable explanation,
including assumptions and important limits. The tutorial uses a temporary
single-launcher preview, not a second tool implementation. After closing, open
the tool normally to configure it and inspect actual results. The
[Practice reference](practice.md) contains the detailed supported subsets.

## Safety and layout

The tour does not execute programs, insert examples, change languages/themes,
copy to the clipboard, save snippets, or write tutorial progress to storage.
Programs, input, breakpoints and saved local data remain untouched.
It may open the DSA dock, switch compact workspace/input-output views and show
a Practice launcher. Its own DSA preview does not add recents. Closing restores
the previous dock visibility/view, workspace/I/O views, debugger disclosure,
workbench section and launcher page.

An active run, debugger, formatter, fullscreen session or open Practice dialog
prevents tutorial takeover; the existing operation is not cancelled.
Background editing and execution shortcuts are blocked while the tour is open.
Targets and cards reposition on resize. Large editor/header surfaces highlight
a bounded top-left region, rather than dimming the entire surface. Detail
pagination keeps the spotlight uncovered without scrolling or clipping copy.
The underlying application can retain its existing document scroll extent;
the tutorial itself neither scrolls it nor claims to eliminate every pre-existing
workspace scrollbar.

README GIFs show sampled actual browser states, not continuous screen recordings,
automatic demonstrations or owner visual acceptance.

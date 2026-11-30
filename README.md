<p align="center">
  <img src="./public/brand/compilerotg-logo.png" width="800" alt="CompilerOTG metallic USB OTG logo" />
</p>

*Brushed-metal OTG artwork with a rose-copper collar and transparent background.*

# CompilerOTG

**[Open the IDE](https://zanark.github.io/CompilerOTG/)** ·
[Workspace guide](docs/workspace.md) ·
[Build & deployment](https://github.com/Zanark/CompilerOTG/actions/workflows/pages.yml)

Nine languages. Browser-local execution. No execution server.

![DeepSeaFoam frosted-glass coding workspace](docs/assets/deepseafoam-workspace.webp)

*DeepSeaFoam leads the workspace: square glass over the supplied ocean photograph,
with its selected 100% wallpaper / 75% glass / +44% text defaults.*

![Real JavaScript and TypeScript execution and C# breakpoint inspection](docs/assets/run-code-animated.webp)

*Real JS/TS output and C# breakpoints: step from `count = 6` to `42`, then continue.*

![Captured dark and light whole-site themes](docs/assets/appearance-animated.webp)

*Five existing theme pairs, adjustable frosted glass, pastel accents and independent panes.
Animations sequence actual captured UI states, rather than continuous screen recordings.
Lossless 2x-resolution playback; [native GIF alternatives](#animation-quality).*

![All five current dark/light theme pairs](docs/assets/theme-gallery.webp)

*All five pairs: DeepSeaFoam/Harbor Daylight, refreshed Academia, Midnight/Campfire,
Plum/Sakura and Aurora/Glacier.*

**Run:** JavaScript · TypeScript · Python · C · C++ · C# · PHP · Lua · SQLite.
**Edit only:** Java. **Debug:** JS/TS · C# · educational C/C++ ([limits](docs/workspace.md)).
Paused locals/parameters are supported; custom watches and expression evaluation are not.

Named, closable code tabs · Per-tab language and source download · IntelliSense · Format/Copy · Breakpoints · Independent editor/console/debugger wrapping · Resizable panes · Fullscreen · Project import/export · Custom wallpapers.

The bent-arrow icons in the editor, Console and debugger toggle wrapping
independently. Their highlighted state means wrapping is on; each choice survives
reload without changing the program or output. The GitHub mark beside the brand
opens this repository in a new tab.

![Independent wrapping in the real editor, console and paused debugger](docs/assets/word-wrap-animated.webp)

*Actual wrapped and unwrapped states preserve the same long source, output and
paused variable. These controls are directly in the panes, not hidden in a dialog.*

## Guided tutorial

Open **Help → Start guided tutorial**, or search **Guided tutorial** in
**Ctrl/Cmd + Shift + P**. Follow **49 highlighted steps in eight chapters**:
writing/copying code, stdin and console, real runs and debugging, the DSA library,
all thirty Practice tools and appearance. Every highlight points at a real control.

Use **Back / Next**, jump between chapters, or close with **Close / Escape**.
On small screens, **More** reveals the next short part of an explanation rather
than hiding it or requiring scrolling. Replay whenever needed. The tour never
runs or inserts code, sends requests, or changes your program, input, breakpoints
or preferences; it restores the prior panels when closed. Active runs are left
alone. [Full tutorial guide and boundaries](docs/tutorial.md).

![Actual highlighted workspace tutorial](docs/assets/guided-tutorial-animated.webp)

*Nineteen actual workspace tutorial states: editor, input/output, debugging,
DSA and appearance. Sampled captures, not a continuous screen recording.*

![Every Practice tool highlighted by the guided tutorial](docs/assets/guided-tools-animated.webp)

*All thirty real tool launchers, one highlighted explanation at a time.
The tutorial previews their controls without executing a program or opening
an active tool. Existing square glass, themes and compact navigation remain.*

## DSA workbench

**Recognize the pattern. Plug in the building block. Learn the internals later.**
Open the floating glass **DSA library** button at the editor's top-right edge.
Use **Browse / Helper / Example / Learn** tabs: search by need, follow your
roadmap stage, then adapt an editable example or insert a reusable helper.
Every block has a simple everyday explanation under **?** or **Learn**.
The language follows your selected file automatically.
Examples open as new independent tabs; nothing runs or replaces your code.

**Learn / Language behavior** explains native surprises with original examples,
expected observations and reference links: C# duplicate insertion returns false,
JS Set.add returns the Set, Python set.add returns None, plus lookup, stack,
queue, heap, search, shared-storage, arithmetic and text-unit differences.
All 24 blocks follow the selected language; Java stays editor-only and unavailable
helpers stay explicit. [Language concepts and deep research](docs/dsa-language-concepts.md).

![Language-specific DSA explanations in the real IDE](docs/assets/language-behavior-animated.webp)

*Nineteen actual reader states across eight languages: duplicate returns,
priority direction, missing keys, empty sums and text units. Java is visibly
editor-only. These are sampled UI captures, not a continuous screen recording.*

**24 patterns / 130 native variants:** all patterns in C#, JS, TS and Python,
with focused C/C++/PHP/Lua/SQLite coverage and editor-only Java. Frequency maps,
sets, stacks, queues, heaps, binary search, ranges, DP, graphs, DSU, strings and
number theory. Unsupported combinations are explicit, not translated guesses.

| Family | Every shipped building block |
|---|---|
| Containers | Frequency map, hash set, bracket stack, FIFO queue, min-heap extraction |
| Search and arrays | Lower bound, prefix sums, fixed sliding window, sorted two pointers, hash-map two sum, monotonic next-greater stack |
| Dynamic programming | Kadane, strict LIS length, 0/1 subset sum |
| Graphs | BFS distances, iterative DFS reachability, Kahn ordering, DSU, dense Dijkstra |
| Number theory | Euclidean GCD, modular binary power, sieve |
| Strings and range structures | KMP prefix function, Fenwick tree |

**122 variants execute through the nine existing providers; eight Java templates
remain editor-only.** Each block includes its input/output contract, complexity,
pitfalls and a simple explanation. These are the shipped 24, not the entire
algorithm survey or a claim that every pattern exists in every language.

![Current paginated DSA library browser](docs/assets/dsa-library.webp)

*Browse one compact page at a time; the table above enumerates all 24 shipped
blocks. Roadmap filters and active-language availability remain separate.*

The square-glass dock shares the editor/console height. Lists and code use
pages; smaller screens use Library / Editor / Console tabs instead of stacking
long windows. Extra help stays in tooltips, and notifications have close buttons.

![C# hash-map building block beside the Aurora editor](docs/assets/dsa-csharp-wide.webp)

*Actual browser capture: the native C# Dictionary helper in the compact dock,
beside the independent editor. Helper and Example are separate tabs; insertion
and copying always use the complete code, not just its visible page.*

[Usage, language matrix, deep research and limits](docs/dsa.md).
The wider algorithm survey is a reading map, not a claim that every DSA has
been implemented. Correct problem modeling and input assumptions still matter.

## Practice tools

**Workspace tools / Practice**, or **Ctrl/Cmd + Shift + P**, opens compact,
paginated tools without another navbar row:

Multi-case verification · Actual runtime benchmarks · Seeded inputs ·
JSON-to-native literals · Personal snippet shelf · Step-by-step
algorithm traces · DSA decision guide · Contract comparison · Favorite/recent
DSA blocks · Worker-isolated regex playground.

**Ten additional tools:** Differential execution against a pasted reference ·
Output difference inspection · Exact integer/bit lab · Unicode inspection ·
Exact combinatorics · Supplied-graph workbench · JSON Pointer queries ·
Text digest verification · CSV/TSV conversion · Complexity budget planning.

**Ten more, all non-DSA:** Markdown code packaging · No-send HTTP recipes ·
Strict text codecs · Timestamps and timezones · UTC cron preview ·
Unverified JWT inspection · Color contrast lab · JSONL explorer ·
SemVer compatibility · IPv4/IPv6 CIDR inspection.

Nothing automatically replaces or runs your program. Full-result copy includes
hidden pages; saved fragments are explicit, language-aware and browser-local.
Verification runs up to eight stdin/expected-output cases. Benchmarks use up to
five measured real runs with an optional excluded warmup, label startup/active/
total wall time honestly, and never summarize failed executions. Both preserve
your code/input and support cancellation; Java remains editor-only. Differential
execution compares two fresh actual programs on up to four inputs; agreement
is not proof of correctness. Inspection tools never run or rewrite the editor.
[Usage, privacy and precise bounds](docs/practice.md).

![The original ten compact Practice tools](docs/assets/practice-tools-animated.webp)

*Actual results and controls for all ten additions, including real verification
and benchmark runs; no new themes, languages or file manager counted as features.*

![Ten additional tools, including real differential execution](docs/assets/developer-tools-animated.webp)

*Actual results for the second ten: real candidate/reference execution, exact
arithmetic, encoding/data inspection and explicit mathematical budgets.
All twenty share the existing paginated square-glass dialog and complete copy.*

![Ten non-DSA developer tools](docs/assets/non-dsa-tools-animated.webp)

*Actual results for the third ten: copy-ready code and requests, strict codecs,
time/schedule inspection, untrusted claims, colors, logs, versions and networks.
All thirty reuse the existing UI; HTTP recipes send nothing and cron only previews.*

## Appearance settings

Text brightness reaches **+200%** (3x RGB, capped at white); +0% and +100%
retain their original 1x/2x meanings. Default (theme), distinct from named
DeepSeaFoam, starts at **80% wallpaper / 98% glass / +43% text**. Sakura starts
at **57% / 77% / +200%**, with pastel accents and deep-blue text outside
the editor. **Light Academia alone starts at 68% / 100% / +200%.**
The other supplied named defaults are **DeepSeaFoam 100% / 75% / +44%**,
**Plum 100% / 100% / +8%**, and **Glacier 88% / 100% / +59%**.
Every theme retains its own three sliders, including custom values, across
switching and reload. Sakura's chrome text stays blue rather than brightening
to white; Monaco keeps its syntax colors and text gain. Reset restores only
the selected theme's slider defaults, not other themes' saved values.
The redundant Follow theme wallpaper option is removed, with old saves migrated.
The day/night scene's water fills the switch's full width.
High transparency/positive text gain can reduce contrast; these selected
appearance values are not an arbitrary-wallpaper accessibility guarantee.

![DeepSeaFoam, Plum, Sakura and Glacier in the current IDE](docs/assets/favorite-themes.webp)

*The owner's four favorites, each using its own selected appearance values.
Named DeepSeaFoam and Default (theme) deliberately remain separate profiles.*

![Light Academia with its dedicated appearance defaults](docs/assets/light-academia-settings.webp)

*Actual Light Academia controls: 68% wallpaper brightness, 100% glass
transparency and +200% text brightness. These values do not carry into
Dark Academia, Sakura or another theme.*

![Sakura appearance controls with its selected defaults](docs/assets/sakura-settings.webp)

*Sakura's requested 57% / 77% / +200% settings, deep-blue reading text and
full-width water in the sun/moon scene. Console and Standard input headings
use 18px Consolas, 50% larger than before. The theme selector now follows
the Console frame's left edge when panes resize.*

The existing **Academia** pair uses your selected open-book, dried-flower and
coffee photograph at night ([Pexels sheep, 1846422](https://www.pexels.com/photo/1846422/)).
Light Academia keeps its previous coffee photograph:
charcoal/iron-green, brass and parchment at night; cream, latte and espresso by
day. Source/encoded hashes and filename-based Pexels attribution are retained in
the [credits manifest](public/wallpapers/credits.json), alongside preserved older assets.

![Dark Academia with the owner-selected open-book and coffee photograph](docs/assets/dark-academia-reading.webp)

*Actual updated workspace: your supplied photograph behind the unchanged Dark
Academia palette, square glass, DSA dock, editor and console.*

<details>
<summary>Switch every existing dark/light theme pair</summary>

![DeepSeaFoam and Harbor Daylight switching](docs/assets/theme-switch-coastal-animated.webp)

*Coastal: dark DeepSeaFoam and light Harbor Daylight.*

![Dark and Light Academia switching with the selected photographs](docs/assets/theme-switch-academia-animated.webp)

*Academia: the new dark reading-and-coffee photograph and unchanged light coffee
photograph. Actual dark/light/dark captures; existing colors and square glass retained.*

![Midnight and Campfire switching](docs/assets/theme-switch-midnight-campfire-animated.webp)

*Midnight's supplied blood moon with deep-navy glass and coral/copper accents;
Campfire keeps its warm ember-red palette.*

![Plum and Sakura switching](docs/assets/theme-switch-plum-sakura-animated.webp)

*Plum and Sakura: dark plum and pastel blossoms, preserving Sakura's selected defaults.*

![Aurora and Glacier switching](docs/assets/theme-switch-aurora-glacier-animated.webp)

*Aurora and Glacier: emerald northern lights and pale icy cyan.*

</details>

## Animation quality

Animations are captured from real **2x-DPI browser rendering**, not enlarged
from smaller screenshots: **2880x1800**, or **2560x1600** for language lessons.
The README plays **lossless, full-color animated WebP**, preserving the captured
pixels without palette reduction. GIF alternatives keep those same native
dimensions and use a separate maximum 256-color palette per frame. GIF cannot
retain full photographic color; lossless WebP avoids that format limitation.

<details>
<summary>Download native-resolution GIF versions</summary>

[Code execution](docs/assets/run-code.gif) ·
[Appearance](docs/assets/appearance.gif) ·
[Word wrapping](docs/assets/word-wrap.gif) ·
[Workspace tutorial](docs/assets/guided-tutorial.gif) ·
[Tool tutorial](docs/assets/guided-tools.gif) ·
[Language behavior](docs/assets/language-behavior.gif) ·
[Practice tools](docs/assets/practice-tools.gif) ·
[Developer tools](docs/assets/developer-tools.gif) ·
[Non-DSA tools](docs/assets/non-dsa-tools.gif) ·
[Coastal](docs/assets/theme-switch-coastal.gif) ·
[Academia](docs/assets/theme-switch-academia.gif) ·
[Midnight/Campfire](docs/assets/theme-switch-midnight-campfire.gif) ·
[Plum/Sakura](docs/assets/theme-switch-plum-sakura.gif) ·
[Aurora/Glacier](docs/assets/theme-switch-aurora-glacier.gif)

</details>

## Workspace tools

Open the four-square **Workspace tools** button in the editor's file toolbar.
The owner authorized publication on 2026-11-29; the linked build/deployment
workflow records which revision has passed and reached Pages.

1. **Workspace command palette** — Ctrl/Cmd + Shift + P searches actions, open tabs and themes.
2. **Source-file import and drop** — open up to 16 UTF-8 files as named independent tabs, without replacing existing code.
3. **Project checkpoints** — explicitly save, preview, restore or delete up to six browser-local project snapshots.
4. **Code recipes** — ten original examples: nine executable languages plus editor-only Java, always opened in new tabs.
5. **Editor preferences** — persistent font size, wrapping, minimap, whitespace and line-number controls.

**The existing fifth pair:** emerald/teal **Aurora** and icy cyan/slate **Glacier**, paired
through the sun/moon control. Their colors match the owner's selected northern-lights
and glacier photographs, hosted locally with Pexels attribution. Square frosted tools,
searchable cards and clearer action hierarchy extend the existing glass style
without another navbar row or a bottom footer.

[Usage, privacy and limits](docs/workbench.md). Checkpoints are explicit local
copies, not encrypted/cloud backups; export important work. Older builds from
before this expansion do not understand the two new theme IDs: use Default
before exporting a project for one of those builds.

The separately qualified local review snapshot remains at
**http://127.0.0.1:4177/** on the owner's machine.

<details>
<summary>Local preview screenshots</summary>

![Aurora running the original C++ prefix-sum recipe](docs/assets/workbench-aurora.webp)

*Aurora: emerald accents and mint/cyan syntax on dark teal glass over the selected
northern-lights photograph, with actual C++ output.*

![Glacier running the same C++ recipe](docs/assets/workbench-glacier.webp)

*Glacier: pale ice-cyan glass and slate/teal reading roles over the selected
glacier photograph, paired with Aurora.*

![Searchable original code recipes in Workspace tools](docs/assets/workbench-recipes.webp)

*The square tools window adds searchable recipes without crowding the navbar.
Opening an example creates a new tab; it does not run or replace your code.*

</details>

## Local

```powershell
npm ci --ignore-scripts
npm run dev
```

Node.js 22.12+ or supported newer LTS.
**Don't run untrusted code or enter secrets. Export important work.**

[Limits & runtimes](docs/product.md) ·
[Runtime notices](docs/runtime-assets.md) ·
[Wallpaper credits](public/wallpapers/credits.json) ·
[Language logos / MIT](public/languages/sources.json) ·
[Development](docs/development.md) ·
[Verification](docs/deployment.md) ·
[Docs](docs/README.md) ·
[Workstreams](TODO/00_INDEX.todo)

<p align="center">
  <img src="./public/brand/compilerotg-logo.png" width="800" alt="CompilerOTG metallic USB OTG logo" />
</p>

*Brushed-metal OTG artwork with a rose-copper collar and transparent background.*

# CompilerOTG

**[Open the IDE](https://zanark.github.io/CompilerOTG/)** ·
[Workspace guide](docs/workspace.md) ·
[Build & deployment](https://github.com/Zanark/CompilerOTG/actions/workflows/pages.yml)

Nine languages. Browser-local execution. No execution server.

![Real JavaScript and TypeScript execution and C# breakpoint inspection](docs/assets/run-code.gif)

*Real JS/TS output and C# breakpoints: step from `count = 6` to `42`, then continue.*

![DeepSeaFoam frosted-glass coding workspace](docs/assets/deepseafoam-workspace.webp)

*DeepSeaFoam: square, translucent windows over the supplied ocean photograph.*

![Captured dark and light whole-site themes](docs/assets/appearance.gif)

*Four theme pairs, adjustable frosted glass and text brightness, pastel accents, independent tabs and draggable panes.*

![Academia, Campfire, Midnight, Plum and Sakura workspace gallery](docs/assets/theme-gallery.webp)

*DeepSeaFoam/Harbor Daylight, moonlit Midnight/ember-red Campfire, Plum/Sakura and Academia.*

**Run:** JavaScript · TypeScript · Python · C · C++ · C# · PHP · Lua · SQLite.
**Edit only:** Java. **Debug:** JS/TS · C# · educational C/C++ ([limits](docs/workspace.md)).
Paused locals/parameters are supported; custom watches and expression evaluation are not.

Named, closable code tabs · Per-tab language and source download · IntelliSense · Format/Copy · Breakpoints · Resizable panes · Fullscreen · Project import/export · Custom wallpapers.

## DSA workbench

**Recognize the pattern. Plug in the building block. Learn the internals later.**
Open the floating glass **DSA library** button at the editor's top-right edge.
Use **Browse / Helper / Example / Learn** tabs: search by need, follow your
roadmap stage, then adapt an editable example or insert a reusable helper.
Every block has a simple everyday explanation under **?** or **Learn**.
The language follows your selected file automatically.
Examples open as new independent tabs; nothing runs or replaces your code.

**24 patterns / 130 native variants:** all patterns in C#, JS, TS and Python,
with focused C/C++/PHP/Lua/SQLite coverage and editor-only Java. Frequency maps,
sets, stacks, queues, heaps, binary search, ranges, DP, graphs, DSU, strings and
number theory. Unsupported combinations are explicit, not translated guesses.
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

Seeded inputs · JSON-to-native literals · Personal snippet shelf · Step-by-step
algorithm traces · DSA decision guide · Contract comparison · Favorite/recent
DSA blocks · Worker-isolated regex playground.

Nothing automatically replaces or runs your program. Full-result copy includes
hidden pages; saved fragments are explicit, language-aware and browser-local.
[Usage, privacy and precise bounds](docs/practice.md).

## Appearance settings

Text brightness reaches **+200%** (3x RGB, capped at white); +0% and +100%
retain their original 1x/2x meanings. Default (theme), distinct from named
DeepSeaFoam, starts at **80% wallpaper / 98% glass / +43% text**. Sakura starts
at **57% / 77% / +200%**, with pastel accents and deep-blue text outside
the editor. Sakura's chrome text stays blue rather than brightening to white;
Monaco keeps its syntax colors and text gain. Explicit saved
customizations are preserved; Reset restores the selected theme's defaults.
The redundant Follow theme wallpaper option is removed, with old saves migrated.
The day/night scene's water fills the switch's full width.
High transparency/positive text gain can reduce contrast; these selected
appearance values are not an arbitrary-wallpaper accessibility guarantee.

![Sakura appearance controls and language-aware DSA dock](docs/assets/sakura-settings.webp)

*Sakura's requested 57% / 77% / +200% settings, deep-blue reading text and
full-width water in the sun/moon scene. Console and Standard input headings
use 18px Consolas, 50% larger than before. The theme selector now follows
the Console frame's left edge when panes resize.*

## Workspace tools

Open the four-square **Workspace tools** button in the editor's file toolbar.
The owner authorized publication on 2026-11-29; the linked build/deployment
workflow records which revision has passed and reached Pages.

1. **Workspace command palette** — Ctrl/Cmd + Shift + P searches actions, open tabs and themes.
2. **Source-file import and drop** — open up to 16 UTF-8 files as named independent tabs, without replacing existing code.
3. **Project checkpoints** — explicitly save, preview, restore or delete up to six browser-local project snapshots.
4. **Code recipes** — ten original examples: nine executable languages plus editor-only Java, always opened in new tabs.
5. **Editor preferences** — persistent font size, wrapping, minimap, whitespace and line-number controls.

**Two new themes:** emerald/teal **Aurora** and icy cyan/slate **Glacier**, paired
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

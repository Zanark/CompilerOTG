# Development workflow

## Prerequisites and commands

Use Node.js 22.12+ (or a newer supported LTS), npm, and Python 3.11+. Git/GitHub
CLI are needed for authorized repository and tracking operations.

```powershell
npm ci --ignore-scripts
npm run dev
npm run build
npm run preview -- --port 4173
npm run test:unit
npx playwright install chromium
npm test
python -m unittest discover -s tests -p "test_*.py"
```

The production browser tests own their preview process, disposable browser
contexts and test programs. Do not run a second preview on port 4173 while
using that test command. No tests run submitted programs on the host.
There is no separate linter configured; strict TypeScript is part of the build.

For optional disk cleanup and the limits of Git recovery, see
[local cleanup and recovery](local-cleanup.md). Never treat ignored private
continuity, capture originals or browser-local code as part of a remote clone.

The runner's CSP explicitly permits the deployed Pages origin and loopback
ports 5173/4173/4175/4177. The owner selected4177for a refresh-only latest-build
review lane; development/browser qualification uses4173with disposable profiles.
Original snapshot files remain protected; no wildcard local origins
or sandbox permissions were added. A custom host requires a deliberate CSP update. Vite serves
development/preview assets with CORS for the opaque-origin runner. Production
hosting must also return CORS headers on JS/WASM assets.

## README presentation

Keep the root README image-led, with exactly three words in each visible
caption. Preserve descriptive image alt text and DeepSeaFoam as the first
actual IDE screenshot. Keep the detailed overview, instructions, runtime and
safety boundaries, capture explanations and native GIF downloads in
[the complete guide](overview.md), linked from the README and documentation
index. Moving prose must preserve its meaning and fix relative links.

## README animation quality

Capture the actual browser at **2x device scale**, not by enlarging an older
PNG or GIF. Desktop1440x900 produces2880x1800 source pixels; the1280x800
language-reader lane produces2560x1600. Retain the source dimensions through
animation encoding. The owner's quality request rules out small, downscaled
GIFs as the primary documentation experience.

Use lossless full-color animated WebP for README playback and retain linked
native-resolution GIF alternatives, with a maximum256-color local palette
per frame. GIF cannot preserve arbitrary full-color photographs. Verify each
decoded lossless frame against its original capture, and check dimensions,
frame order/count and duration. Review representative actual renders at useful
scale; a dimension or hash alone does not establish sharpness. Samples are
actual UI states, not continuous recordings. Use the isolated browser lane,
never the owner's active profile or tab.

## Architecture

### Highlighted tutorial

`src/tutorial.ts` owns the explicit, chaptered walkthrough and its read-only
content. A native modal dialog provides the keyboard boundary; a fixed spotlight
and measured glass card highlight a real control. Candidate placements avoid
the highlighted region. If none fits, word-boundary detail pages retain the
complete explanation behind More/Back instead of scrolling or clipping it.
ResizeObserver and viewport resize remeasure without a persistent animation loop.

`src/main.ts` captures/restores presentation state and routes existing compact
views. DSA `preview` explicitly suppresses collection visits. Practice exposes
launcher-page capture/reveal, not execution; a temporary one-launcher preview
uses the original button and metadata. Workbench restores its previous section.
No project/store schema, runtime provider, dependency or theme changes.
The tutorial refuses active-operation takeover and intercepts background command/
execution shortcuts. [User behavior and limits](tutorial.md).

### Language-aware DSA workbench

The [DSA guide and research survey](dsa.md) distinguish ready implementations
from the larger reference taxonomy. Catalogue metadata, native code variants
and the non-modal UI are separate modules. The active Monaco/tab language is
the only language selector: no hidden cross-language fallback. Draft examples
are transient per pattern/language; opening one reuses atomic independent-tab
creation. Insertion checks locks, duplicate markers, source length and the
complete prospective project before one Monaco undo transaction. It inserts
at a collapsed cursor and never replaces selected user code or rewrites imports.
Scope and judge-signature integration are explicitly the caller's responsibility.
The dock uses spare horizontal space with Browse/Helper/Example/Learn tabs,
measured result/source pages and a shared viewport-bounded pane height.
`src/dsa-roadmap.ts` separates the preserved HashMap-first study sequence and
reference-only gaps from shipped implementations. `src/dsa-code-pages.ts`
returns contiguous UTF-16 offsets; visible-page editing splices into the full
draft and follows the caret after repagination. Copy/Insert/Open always consume
the entire source. Compact workspace and I/O tabs replace stacked panes at
narrow widths; the existing editor/output content scroll remains available.
Global and library notices are explicitly dismissible. No runtime provider,
dependency or project schema changes.

`src/dsa-language-concepts.ts` supplies nine semantic families for all ten
editor languages, mapped to all 24 blocks. Learn / Language behavior uses
the same measured, contiguous text paging as code; the source link and
explicit complete-program copy remain outside the page content. Reading
never invokes a provider, inserts code or creates a tab. Java remains
editor-only. Focused model checks cover all 240 selection contexts; separate
browser cases cover reader preservation and actual execution of the 81
non-Java examples. [Research, native contracts and limits](dsa-language-concepts.md).

### Local workbench

The [workbench guide](workbench.md) documents the five workbench features.
`src/workbench.ts` owns dialogs and guarded optional local stores;
`src/workbench-state.ts` validates source imports, editor preferences and complete
checkpoint snapshots. `src/recipes.ts` contains original programs, not network
templates. Source batches attach only after all decoding/name/size checks and
prospective workspace serialization pass. A captured workspace-object identity
prevents delayed imports crossing project replacement without discarding current
edits in the same project.

Project JSON and checkpoint restore share one model-disposal/reselection path.
Checkpoint restore parses a fresh copy, preventing live edits from mutating
saved history. Existing unreadable optional stores are write-protected until
explicit reset/clear. Failed persistence is visible and does not manufacture a
saved checkpoint. Preferences update Monaco without rewriting documents.
The three visible wrap toggles and settings selects share the same preference
update path. Editor wrapping defaults off; legacy console/debugger settings
default on. The existing v1 parser accepts missing new fields but rejects
explicit non-booleans. Pressed state, Monaco and pane CSS stay synchronized.
The GitHub navbar link is grouped beside the brand, outside the measured
console-aligned theme controls, and uses `noopener noreferrer`.
Commands reuse existing action/disabled-state logic; F1 editor commands remain.
The initial qualification was local-only; the owner subsequently authorized
publication on 2026-11-29. Future changes still require their own applicable
publication authority; passing tests alone does not grant push/Pages permission.

Aurora/Glacier extend the existing theme pair/allowlists and finite wallpaper
cache. The owner-selected Pexels photographs use the same self-hosted WebP path
and photographer links as other photo presets. Changing from SVG to WebP gives
existing browsers a distinct asset URL; superseded SVGs remain available for
earlier builds. Midnight now uses immutable `midnight-blood-moon.webp` with photo
identity33820641, replacing its earlier moon without overwriting pinned assets.
Its navy/coral roles also drive explicit Monaco bracket colors.
Glacier has a native 84/82 reading-tint baseline; its supplied default is now
88% wallpaper / 100% glass / +59% text. New theme IDs
are not understood by pre-expansion parsers: use Default when transferring
an export to one of those older builds.

### Appearance state

`src/editor-themes.ts` defines paired variants and default resolution.
`src/main.ts` coordinates selection/mode changes: resolve the variant, align the
mode, apply root palette roles and Monaco, then select the matching wallpaper.
The CSS palette lives on the root so all panes and widgets inherit the same
roles. `src/wallpaper-settings.ts` maps paired variants to their photographs;
wallpaper-only controls never mutate workspace theme state.

Appearance profiles use the actual editor-theme selector identity, not only
the resolved palette: Default and DeepSeaFoam remain distinct, as do each
pair's light/dark variants. `selectWallpaperTheme` snapshots the outgoing
three-field appearance, restores the destination profile (or its own defaults)
and applies per-field default provenance. Slider overrides detach only that
field in that profile. `appearanceTheme` identifies the top-level active
snapshot; validated optional `appearances` entries retain inactive snapshots
inside the existing v1 wallpaper store. Legacy shared values are adopted by
the active theme only. Async image completion preserves the current profile
identity/map along with current slider values and provenance. Reset retains
the other profiles while restoring the active theme's defaults.

The theme dropdown, sun/moon control and wallpaper popover live in the
workspace-width navbar. All five workspace header instances use shared
6pxvertical/12pxhorizontal padding; most action groups use six-pixel spacing, with a larger
brand/action gap. Preserve the compact45.6pxlanguage bar and32pxfilled logos.
Its language label and Run actions use4pxinline gaps to fit the136pxselector
with a12pxleft text inset, including Java's full editor-only label. At320px,
the new larger side insets can wrap action groups rather than clip controls.
Sakura retains `plum-light` storage identity; removed Paper selections migrate
to Default without rejecting otherwise valid code projects.
The layout observer publishes the actual Console width for the navbar action
group: its bounds match that column's inner13pxinsets, including after resizing.
Actions have12pxminimum horizontal gaps and wrap instead of squeezing the
112x32day/night scene. The navbar retains46pxheight when the entire group fits
on one row (1440pxdefault layout); narrower Console columns wrap instead of
truncating labels. Its white clouds/blue day sky are decorative SVG/CSS;
the existing sun/moon orbit and reduced-motion behavior remain unchanged.

Theme selection explicitly resets the background override, but ordinary reload
does not. Existing asynchronous revision guards prevent an older custom-image
load from replacing a newly selected theme's image. Image brightness remains a
separate cosmetic setting, not a filter on text or windows. New variants extend
the existing v1 theme allowlist; project/source storage is not replaced.

Bundled photographs have a page-local cache keyed by the finite preset IDs.
Repeated and in-flight selections reuse the same image/decode promise rather
than creating more full-resolution decoders during rapid reversals. Failed loads
are removed from this cache so a later selection can retry; genuine failures
still report an error. Custom links/files retain their existing validation,
storage and object-URL lifetimes and are not accumulated in this cache.

Most light surfaces use48%chrome/52%editor tint, softer colored syntax/text and one
subtle neutral text shadow, not the rejected white etched halo or near-black ink.
Fine luminous square edges and diffuse shadows follow the owner's supplied
frosted-glass references; the wallpaper contributes color through the panes.
Review actual supplied-photo renders, including comments, line numbers and
secondary UI; arbitrary custom images can reduce contrast. The former4.5:1
black/white-extreme requirement applies to the opaque reduced-transparency
fallback, not the owner's newly chosen transparent appearance. Keep its ten-
language sampled contrast regression. Campfire retains its ember-red focus.
Following a further actual-preview rejection, Campfire uses ivory reading
roles on smoked-red glass with a backdrop-only brightness filter. Its dedicated
transparent black/white-pixel contrast regression fails the prior red-on-brown
artifact at 2.1206:1 and passes the correction; do not substitute the opaque test
or red-accent hue checks for this reading-surface check.

Sakura now has explicit sky-blue tint and navy/berry reading roles. Its native
80% chrome/78% editor tint is a deliberate readability exception, not the
generic 48%/52% treatment. Actual default-wallpaper text coordinates are checked
against composited pixels after temporarily hiding glyph fill, without moving
the layout. Opaque ten-language contrast remains a separate check.

The optional `glassTransparency` percentage in `cotg.wallpaper.v1` overrides
the root `--glass-tint-override` for glass surfaces, never element opacity.
Missing metadata preserves native theme defaults; invalid values reject without
overwriting saved preferences. Image completion merges the current appearance
slider values, so pending image work cannot restore stale transparency.
Theme changes preserve the override; Reset clears it. Reduced transparency
and fullscreen keep opaque reading fallbacks. Query Monaco token nodes and read
their colors within one browser evaluation: a locator snapshot can detach while
the editor asynchronously recolors.

Optional `textBrightness` uses validated 0-200 metadata and a
different rendering path: a positive value sets `--text-gain` to 1-3 and enables
relative `-webkit-text-fill-color` on each text element/pseudo-element. Resolve
from each element's `currentColor`, not a root-inherited computed fill, so Monaco
syntax and secondary UI keep their own colors. No parent `filter`, opacity,
theme-palette mutation or background recoloring is involved. At zero, remove
the activation attribute entirely to retain original typography. Preserve the
live value when asynchronous image work commits; +0 remains1x and +100 remains2x,
with no renormalization. Reset restores the active theme's defaults. Unsupported
relative-color browsers retain normal text with an explicit disabled control.

Fresh/Reset appearance follows the selector's actual identity: Default(auto)
uses80%wallpaper/98%glass/+43%text, Sakura uses57/77/+200, and other named
palettes retain45/nativeglass/+0. Named DeepSeaFoam is not Default even though
they resolve to the same dark colors/photo. Optional validated `themeDefaults`
tracks the unmodified fields; adjusting one slider detaches only that field.
Explicit older saves have no marker and remain unchanged. Preserve both the
live values and this provenance across image completion. Follow theme is
removed from the picker; legacy saved `editor` canonicalizes to `website`.
The scene's water SVG uses `preserveAspectRatio="none"` so the actual path,
not merely its CSS box, fills the wide switch.

The owner's selected Sakura77%transparency/+200%gain supersedes the earlier
67/57/+79 selection and the still-earlier
strong-tint/unboosted default qualification. Preserve the4.5:1regressions
explicitly for **unboosted native tint** (including opaque fallback), rather
than measuring base CSS colors while claiming boosted glyphs passed. Separate
browser checks assert the actual requested57/77/+200 values and pastel accents.
Outside Monaco, Sakura uses deep-blue `#153b69` text and explicitly bypasses
positive text-fill gain; editor syntax still uses the existing gain path.
Verify rendered fill as well as base CSS color. Console/Standard input headings
use18pxConsolas instead of12px, an exact50%increase.
This intentionally selected presentation does not inherit the older default's
contrast guarantee; high gain/light surfaces remain explicitly cautioned.
Older snapshots accept text gain only through100; a saved higher value is
therefore invalid to them and remains protected until their explicit Reset.
Project JSON is unaffected because appearance stays in its separate browser
store. Keeping old code/assets does not roll back browser-local preferences.

For appearance-only verification, use `unified-themes.spec.ts`,
`wallpapers.spec.ts`, `glass-languages.spec.ts` and the affected coastal/editor
cases in a disposable local browser lane. Actual image pixels, whole-site palette
roles, every family toggle, native dropdown pointer/keyboard behavior, reload,
mobile layout and accessibility fallbacks matter; a build alone is insufficient.

### Pane layout

`src/layout.ts` owns pointer-captured, touch and keyboard resizing. Desktop
columns use bounded ratios; editor/output height and the debugger/input split
have usable minima. A ResizeObserver keeps output aligned with the actual
editor pane and lets Monaco's existing automaticLayout follow its container.
Narrow layouts resize stacked heights rather than nonexistent side-by-side
columns. Fullscreen temporarily bypasses normal synchronization.
While DSA is open, the library/editor/output column share the available viewport
height. Resize and notice changes recompute the bound; compact mode uses
Library/Editor/Console and Output/Input/Debugger tabs. `#app` establishes a
flow root so the first child's margin cannot add document overflow.

Local `cotg.layout.v1` preferences are validated independently of project
imports. Drag completion/keyboard adjustments save explicitly; Escape restores
the pre-drag layout. Storage/parse failures warn without overwriting programs.
`tests/browser/layout.spec.ts` exercises actual divider movement, local
persistence, keyboard limits, pointer cancellation, actual touch events and
blocked storage in disposable contexts.

### Execution

Code tabs retain the original v1 workspace as the primary tab and add optional
validated tab states. Each state owns independent language buffers, not shared
references to the primary documents. Monaco models are created lazily with
unique tab/language URIs; decorations, diagnostics and session-only view states
are keyed by those models. TypeScript's forced-module detection keeps standalone
same-language programs out of each other's semantic global scope.
Optional validated `name` fields are display/download stems, not model URIs;
`tabFilename` supplies the active language extension. Renaming never recreates
models. `primaryClosed` preserves v1 compatibility while removing the original
tab from the visible list; closing it clears its old buffers and disposes only
its models. An empty list selects no model and disables document actions without
destroying theme, layout or project-backup controls.

```mermaid
flowchart TD
    A[Validated v1 workspace] --> B[Original buffers when open]
    A --> C[Optional additional tab states]
    C --> D[Independent language buffers]
    B --> E[Selected tab and language]
    D --> E
    E --> F[Unique lazy Monaco model]
    F --> G[One execution request]
    G --> H[Shared console and originating-model diagnostics]
```

Changing tabs saves/restores the model's view state without recreating its undo
stack. Debugging/formatting lock selection, and a running model cannot be closed.
Import disposes old models before recreating the selected one; close disposes
only that tab's models and decorations. Model-bound runtime snapshots prevent
late diagnostics leaking to another same-language tab. `tabs.spec.ts` covers
real same/mixed-language execution, reload/import, formatting undo, debugger
locks, late failures, independent completions and narrow keyboard navigation.
It also verifies original/last-tab closure, persistent empty-state import,
renaming without losing undo, exact UTF-8 source-download bytes and independent
full-project backup. Filename and closed-state validation live in workspace
unit tests; malformed imports reject before replacing live state.

```mermaid
flowchart TD
    A[Monaco and per-language documents] --> B[Validated execution request]
    B --> C[Disposable opaque-origin iframe]
    C --> D[WASI worker: JS / TS / Python / C / C++ / PHP / SQL]
    C --> E[Roslyn and .NET worker: C#]
    C --> F[Separate JS/TS ES5 debugger worker]
    C --> J[C/C++ JSCPP debugger worker]
    E --> K[C# semantic source checkpoints]
    C --> I[Lua 5.4 worker with native stdio]
    D --> G[Private channel: bounded output and status]
    E --> G
    F --> G
    I --> G
    J --> G
    G --> H[Console; context removed on completion or Stop]
```

`src/languages.ts` defines the supported documents and samples;
`src/workspace.ts` validates portable state; `src/execution.ts` owns context
lifetime/timeouts. Providers never access Monaco or persisted workspace state.
`src/runner.ts` is the bridge; `src/protocol.ts` is the shared boundary.
Future block editing should produce ordinary source rather than bypass it.
See [workspace and debugging](workspace.md) for breakpoint/source-map behavior,
the cumulative active-time budget and each separate debugging boundary.

C/C++ Debug wraps the pinned interpreter's generator visitor, not a series of
replayed executions. `tools/build-cpp-debugger.mjs` verifies the immutable input
hash and applies exactly one AST-export patch; it does not change the parser or
execution semantics. The worker's short-lived UMD export object is removed as
soon as initialization finishes. Scheduling yields keep empty loops stoppable.

C# Debug compiles the original source for genuine diagnostics, loads our own
`CompilerOTG.Instrumentation.dll`, and instruments using Roslyn semantic and
definite-assignment analysis. Async checkpoints and awaited user calls retain
real .NET state. Worker commands change private JSHost properties; they do not
queue `compiler.invoke` behind the pending `compiler.run`. A separate helper
source file preserves file-scoped namespace validity. `#line` directives preserve
original source coordinates. No vendor .NET runtime patch is added.

To rebuild our instrumenter, install the pinned .NET SDK, then:

```powershell
Push-Location tools\csharp-debugger
dotnet build -c Release --nologo
Pop-Location
Copy-Item .local\native-debugger\bin\Release\net10.0\CompilerOTG.Instrumentation.dll public\runtimes\debug\
node tools\build-cpp-debugger.mjs
node scripts\check-runtime-assets.mjs --record
```

`global.json` selects SDK 10.0.115/Roslyn 5.0, matching the browser compiler.
Ordinary website builds use the reviewed checked-in DLL and need no .NET SDK.
After rebuilding the DLL, update its exact digest in
`public/runtimes/debug/provenance.json` before recording the runtime manifest.
Run `native-debuggers.spec.ts` against the production candidate after rebuilding;
an instrumenter compile alone does not qualify execution.

The WASI provider deliberately uses synchronous `WASI` inside our own worker,
with pre-supplied stdin. Unlike Runno's `WASIWorkerHost`, this does not require
SharedArrayBuffer or COOP/COEP headers. Do not add a service worker merely to
copy an upstream quickstart: GitHub Pages does not supply custom response
headers, and this execution mode does not need them.
PHP is an actual CGI build: its environment names `/main.php` and supplies a
byte-counted POST body. The console strips only the native CGI header block;
the bounded virtual log carries real plain-text errors to stderr. Do not
rewrite user PHP or pretend this binary supports CLI `STDIN`. SQLite opens a
fresh `:memory:` database and reads `/main.sql`, bailing on actual SQL errors.
Wasmoon always receives the vendored Lua WASM URL, never its default unpkg
fallback. Its native FS byte reads/writes bind stdin/stdout/stderr, preserving
split UTF-8 and EOF. Native `ExitStatus` objects retain `os.exit` statuses;
ordinary Lua exceptions remain nonzero failures with native file locations.

The .NET host explicitly sets `dotnetSidecar`: the retained .NET loader otherwise
mistakes a worker with an existing message handler for an internal pthread and
never resolves its core-asset startup gate. Worker bootstrapping queues the
first request until the dynamically imported provider has installed its handler.

Java documents remain supported for editing and portability, but no Java
execution provider is shipped. CheerpJ's CDN iframe transport did not initialize
under inherited opaque-origin sandboxing; isolation was not relaxed to enable it.

On Windows, an installed Edge can be used without downloading Chromium:
`$env:PLAYWRIGHT_CHANNEL='msedge'; npm test`.
To check an already published deployment, set `LIVE_URL` to its full base URL
before `npm test`; no local preview is started in that mode.

## Runtime assets and reproducibility

WASI and Roslyn browser assets are vendored under `public/runtimes`, not fetched
by an installation lifecycle script. Production builds copy this explicit
public-only tree; private context and developer receipts never enter it.
See [runtime provenance](runtime-assets.md) before upgrading.
`node scripts/fetch-wasi.mjs --additional` explicitly acquires PHP/SQLite and
copies the pinned installed Lua WASM. `node scripts/fetch-runtime-licenses.mjs
--additional` retains package notices and PHP/StyLua source/build archives.
Neither runs at install/build time. Re-record the manifest only after reviewing
the exact new bytes: `node scripts/check-runtime-assets.mjs --record`.

## Bounded work and ownership

Practice regression suites are `practice`, `practice-execution`,
`developer-tools`, `differential` and `non-dsa-tools` under `tests/browser`. They cover all nine
actual candidate/reference providers, cancellation during the reference run,
same-failure rejection, exact text boundaries, stale native WebCrypto completions
and every tool/launcher page at narrow/short dimensions. Title matches rank
before keyword-only command matches so long help text cannot hijack **New code**.
Model tests do not substitute for these actual-browser/provider checks.

The third ten developer features use strict models in `web-tools.ts`,
`time-tools.ts` and `developer-data.ts`; shared `utf8.ts` rejects lone
surrogates for both digests and codecs. Cron search uses a disposable worker,
with actual-worker results and deliberately nonresponding-worker
cancel/close/timeout regressions. HTTP generation sends nothing, JWT claims
remain untrusted and CIDR inspection sends no packets. No new dependency,
provider, theme or project schema is introduced.

`tests/browser/practice-results.ts` waits for fonts and rendered frames before
joining result pages: ResizeObserver can repaginate the initially revealed
textarea. Reading slices from two layouts produced malformed/duplicated JSON
in the hosted browser even though model output and local checks passed.
Narrow launchers show two fully labelled cards; geometry covers every actual
page rather than assuming equal label heights.

Use the [numbered index](../TODO/00_INDEX.todo) and stable Workstream-ID
dependencies, not a flat checklist. Keep source implementation, technical
qualification, human acceptance and deployed revision distinct.

The first implementation starts from no existing user-facing runtime. The
candidate is this checkout's production build, served on loopback in an
agent-owned test lane. Tests use disposable profiles/storage and known sample
programs. A live Pages deployment is the separately authorized public lane.
Do not automate or reload a user's existing browser tab, or terminate processes
by name. Test servers are managed by Playwright and must release their port.

For each meaningful milestone update guides, workstream evidence, index and
the [causal ledger](../TODO/03_DEVELOPMENT_LEDGER.todo). Synchronize reviewed
public-safe descriptions using the [tracking guide](github-tracking.md).
Commit substantial verified outcomes with verified Zanark author/committer
identity, never global Git reconfiguration.

# Workspace appearance and debugging

The language selector displays a 32px self-hosted Devicon logo before the name;
the native keyboard-accessible selector and Java's editor-only status remain.
The mark floats on the toolbar with a restrained dark drop shadow, not a pale
halo, raster replacement,
gray tile or enclosing border. Labels fit on one line beside the picker arrow.
C's original silhouette is recolored saturated
blue for visibility; the original and modified hashes are both recorded.
The language toolbar is 45.6px tall, 40% shorter than the original 76px bar;
its logo and controls scale to fit. Equal header insets make the desktop navbar
46px tall; very narrow resized panes wrap controls rather than clip them.
This supersedes both the rejected 100px toolbar and the subsequent 76px restore.
Pinned SVG sources/hashes and the retained MIT notice are in
[language-logo provenance](../public/languages/sources.json) and
[license](../public/languages/LICENSE). These are language identities, not
endorsements or a grant of trademark rights.

The theme selector starts at the Console window's outer left edge. Navbar
action width follows the measured frame and navbar padding, rather than a
second hard-coded inset. The DSA launcher still ends at the editor's right
edge; both anchors follow pane resizing and opening/closing the library.
Narrow layouts retain wrapping controls rather than overflowing the page.
The GitHub mark beside the brand opens the exact source repository in a new
tab. Bent-arrow buttons directly in the editor, Console and debugger independently
toggle visual word wrapping, with a highlighted on state. Defaults are editor
off, console/debugger on; choices persist across reloads. Source and output are
never rewritten. [View preferences, reset and storage limits](workbench.md#5-persistent-view-settings).

The editor and output windows blur independently, with 60% editor tint and
50% chrome tint in dark variants. Light variants use 52% editor/48% chrome tint,
softer colorful foregrounds and a single subtle neutral shadow. The owner
rejected the previous near-black text and white etched halo; those are removed.
Pastel UI fills remain separate from colored syntax, including bracket colors.
Wallpaper remains visibly transmitted through code, console and input; text and
controls are not faded. Fine luminous borders, a faint surface sheen and diffuse shadows lift
the navbar, editor/output windows, dialogs and wallpaper popover above the image.
Square edges remain. Reduced-transparency preferences
restore opaque panes without blur or text shadow; unsupported backdrop filtering also retains
opaque fallbacks. Fullscreen keeps its opaque reading surface.
The owner's supplied references guide the glass material, not their rounded
corners, icons or layouts. Transparent mode cannot guarantee contrast over
arbitrary photographs; the opaque reduced-transparency fallback retains the
sampled 4.5:1 code/UI contrast check.

Campfire deliberately separates reading text from its red theme accents:
ivory text and warm syntax sit on smoked-red panes, not red glyphs on brown
glass. A backdrop-only brightness filter controls flame highlights without
dimming text. Its existing light-counterpart/day-mode identity is preserved;
the reading surface is intentionally no longer pale pink. A dedicated real
transparent-pane regression checks Campfire code/UI over black and white
backdrops, separately from the opaque fallback.

Sakura uses a sky-blue reading tint with navy text and muted pastel-rose
accents. Its selected defaults are 57% wallpaper brightness, 77% glass
transparency and +200% text brightness, superseding 67/57/+79.
Outside-editor text stays deep blue independently of text gain; Monaco
retains its own syntax and gain. The earlier unboosted native
80% chrome/78% editor tint remains the separately checked reading baseline,
not a contrast guarantee for the newly selected translucent/boosted defaults.
A separate actual-wallpaper check measures background pixels behind the
unboosted tokens, line numbers and secondary labels.

**Glass transparency** is directly below wallpaper brightness. It changes the
tint opacity of frosted windows, navbar, menus, dialogs and dropdowns together:
0% is opaque and 100% removes the colored tint while retaining blur and edges.
It does not fade text or alter wallpaper brightness. The setting persists
across reloads and themes, outside code exports. Before customization each theme
keeps its own defaults; Reset restores those defaults. High transparency or
custom photographs can reduce contrast. Reduced-transparency/unsupported-blur
fallbacks and fullscreen retain opaque reading backgrounds; Monaco suggestions
and hover widgets also retain their solid reading surfaces.

**Text brightness**, immediately below glass transparency, reaches **+200%**
(3x RGB color gain, clipped at white). **+0%** retains unchanged theme text
and **+100%** retains its original 2x gain; neither is rescaled.
It brightens editor syntax, line numbers and interface glyphs (except Sakura's
deliberately deep-blue chrome text) without changing
wallpaper brightness, glass colors, text opacity or layout. Semantic color roles
remain independent. Explicit slider overrides persist within their own theme
profiles across selection changes/reloads; Reset restores the selected theme's
defaults. Default (theme), not named DeepSeaFoam, starts at
80% wallpaper / 98% glass / +43% text. The supplied named defaults appear below.
Brighter text may reduce contrast on light backgrounds. Browsers without
relative text-color support show an explicit unavailable message and disable it.

## DSA building blocks

The top-bar **DSA library** follows the active file's language. Search by a
problem cue, read the contract and assumptions, then open an editable example
in a new tab or insert a helper as one undoable edit. Nothing runs automatically
or replaces selected code. See the [DSA guide and research](dsa.md) for the
24 patterns, native-language matrix, scope-placement rules and broader reading
map. Browse/Helper/Example/Learn tabs, plain-language help and roadmap filters
keep secondary text hidden until needed. Paged content and compact workspace
tabs keep the dock within the shared pane height. Notifications have close
buttons. Console and Standard input headings use 18px Consolas, 50% larger.
Java examples remain editor-only.

## Brand

The owner renamed the product and GitHub repository **CompilerOTG**.
The logo interprets their supplied USB OTG adapter as a compiler connector:
gold housing, seafoam code brackets and a Run symbol. The original reference
is preserved below. Navbar/favicon share a proportionally
downsampled crop of the canonical textured device, embedded in a self-contained
SVG; the larger lockup is not loaded into the editor toolbar.
Neither reference imagery nor the rebrand adds marketing
sections to the website.

<img src="./assets/otg-usb-reference.png" width="300" alt="Owner-supplied gold USB OTG adapter reference" />

*The unchanged owner-supplied OTG photograph inspired the original logo; it is
not the generated logo artwork.*

The checkout directory, `cotg.workspace.v1` storage key, v1 export schema,
repository node ID and workstream identities are intentionally unchanged.
Existing projects remain importable; full-project backups are named `compilerotg.json`.
Old v1 saves/exports gain sample PHP/Lua/SQL documents only when those new
documents are absent. Existing source, stdin, active language, breakpoints and
editor palette are preserved. Explicitly malformed new documents still reject.
New language edits and inputs round-trip independently in the same schema.

## Minimal interface

The workbench expansion adds a single four-square Workspace tools button in
the file toolbar, not another navbar row or bottom footer. Its
[workbench guide](workbench.md) covers workspace commands, source import/drop,
explicit local checkpoints, code recipes and persistent editor-view settings.
Aurora/Glacier add a fifth paired family. Their owner-selected northern-lights
and glacier photos coordinate with emerald/teal and icy cyan/slate palettes;
Glacier's native 84% chrome/82% editor tint remains its separately checked
unboosted reading baseline, not its newly supplied 100% glass default.
[Deployment records](deployment.md) separate local checks from public delivery.

The editor is the main view. The header contains project import/export, Help,
the theme selector, sun/moon button and icon-only wallpaper hamburger. There is no hero, slogan, marketing section or descriptive
footer. Help holds secondary runtime/privacy guidance; actual failures remain
visible beside the workspace.
There is no bottom status footer. Help contains the current save status and
selected runtime; storage failures still show a visible warning in the workspace.

The language selector has a 12px left text inset in a 136x32 control. Compact
4px inline gaps preserve compact controls and the complete Java editor-only
label. Headers have 12px left/right padding and retain 6px vertical padding;
editor/output/status footers also have 12px side insets. At very narrow widths,
controls wrap instead of clipping labels or reducing text size.
The navbar spans the combined editor/output workspace, with space after the
brand. Its controls wrap and remain directly available on narrow screens.
On desktop its action group spans the Console column's inner width and follows
pane resizing, with12pxminimum gaps. The day/night scene is112pxwide and32px
high; day mode has white cloud artwork on blue sky. Narrow screens wrap the
group without shrinking the scene back to its former miniature size.
The artwork fills the entire 110x30 button interior with no inset frame.

The owner selected **Material Design styling within the existing TypeScript
application**, not a migration to React/MUI. Flat square geometry, clear action
hierarchy, fine edges and restrained elevation apply throughout. Rectangular
surfaces, controls and Monaco widgets do not have rounded corners. Circular
breakpoint dots and the celestial artwork are intentional non-rectangular icons.

Palette sources are the canonical `palette/deepseafoam.json` and
`palette/harbor-daylight.json` in
[DeepSeaFoam](https://github.com/Zanark/DeepSeaFoam). Dark uses near-black teal,
blue-green panels and seafoam; light preserves separate limestone, sea-glass and
ivory roles. `src/appearance.ts` gives Monaco the same semantic roles, not its
stock black/white theme. Monaco's ESM imports supply its CSS; importing the
precompiled default-theme stylesheet too would overwrite the custom token colors.

Glass uses dimmed photography over coastal gradient fallbacks, separated
floating panes, blur and fine grain. Monaco's background is transparent over the tinted editor
surface; suggestions and hover widgets keep solid reading backgrounds.
Reduced-transparency and forced-color
preferences keep controls readable. These mechanisms do not claim universal
contrast certification.

The theme scene follows the requested CareerOS behavior: the sun rises on the
right/east and sets on the left/west. A 1.2-second counter-clockwise orbit samples
its actual rendered position before an interrupted toggle, rather than snapping
back to an old endpoint. Reduced motion snaps directly to the new final state,
including when the preference changes mid-animation. Theme persists with the
existing workspace; no CareerOS preference key or user data is imported.

## Unified themes

The navbar theme selector styles the **entire IDE**: editor syntax, completion/hover
widgets, navbar, windows, console, input, menus, controls and matching wallpaper.
**Default (theme)** replaces the old "Follow website" label without changing
the stored `auto` value. Dark/light switching stays within the selected family:

| Dark | Light | Default photographs |
|---|---|---|
| DeepSeaFoam | Harbor Daylight | Owner-selected ocean / dock |
| Midnight | Campfire | Owner-selected blood moon / campfire in snow |
| Plum | Sakura | Owner-selected lilacs / sakura petals against blue sky |
| Dark Academia | Light Academia | Open book and coffee / coffee |
| Aurora | Glacier | Northern lights / glacier |

Midnight uses the supplied jaqor blood-moon photograph (`33820641`) with deep-navy
surfaces and coral/copper accents, including matching Monaco brackets.
Earlier Shantum Singh, Joshua Woroniecki and Masi images remain bundled with
their original receipts, but are not theme choices.
These are self-hosted assets, not Pexels runtime requests.
Midnight's URL includes its photo ID so an already-cached older image cannot
remain current after a replacement.

Light Academia uses warm parchment and brown/rose roles throughout, not teal
console chrome. Campfire is Midnight's light variant, with warm reading surfaces,
deep ember-red syntax and coral-red pastel accents over the campfire-in-snow
photograph. The owner's later red-focus request supersedes the earlier icy-blue
UI and peach-only accent treatment. It retains the
`campfire-light` storage ID. The former independent dark Campfire and Midnight
Light selections migrate to this single light variant without losing programs.
Switching back selects Midnight's night photograph; brightness is unchanged.

Selecting a theme or pressing the sun/moon button restores its default
wallpaper while retaining image brightness and the saved custom image for
later reuse. Changing only a wallpaper, its brightness, or choosing **No
wallpaper** never changes the palette. Those overrides survive reload.
Legacy editor-only selections now determine the whole-site palette; original
source, input and breakpoints remain intact. This deliberately supersedes the
previous independent editor/website palette behavior.

Sakura retains the stored `plum-light` ID for existing projects, with sky-blue
surfaces and petal-pink accents. Paper and Paper Dark have been removed from both
pickers and the bundled backgrounds. Legacy Paper projects use Default (theme)
without losing their source, inputs, breakpoints or saved mode; a removed Paper
wallpaper selection follows the active theme while retaining brightness.

Language, theme and wallpaper dropdowns have larger spacing, square fine edges,
accent underlines and theme-aware surfaces. Browsers with customizable native
select support also show styled, scrollable option menus with selection marks
and keyboard navigation. Other browsers retain an accessible native menu.
Reduced transparency makes surfaces opaque, and reduced motion disables arrow
animation.
All workspace top bars use the same six-pixel padding on all four sides and
six-pixel gaps: navbar, language bar, file bar, console and standard input.
Their controls align at 32px; the language bar remains 45.6px high at normal widths.
The navbar spans the combined editor/console workspace, with room between the
brand and the actions. Theme selection, the sun/moon switch and wallpapers are
all there; appearance settings no longer occupy the editor's file bar.

## Independent code tabs

Press **+ New code tab** beside the file strip to open a fresh starter in the
current language. Each tab has its own language selector state, source buffers,
standard input and breakpoints. Two tabs may both use C#, Python or any other
supported language without overwriting each other. Changing a tab's language
retains its previous language buffer, just as the original workspace did.

Click a tab to switch; with a tab focused, Left/Right cycles and Home/End selects
the first/last tab. The strip scrolls within the editor on narrow screens.
Cursor/scroll positions and undo histories survive switching during the session;
local saves and portable exports preserve code, language choices, input,
breakpoints and the selected tab, not Monaco's undo/view history.

Run, Debug, Format, Copy and Reset act on the selected tab. There is still one
shared console and one execution at a time; tabs are independent programs, not
linked files, modules or a multi-file project. Normal Run may continue while
another tab is viewed; its diagnostics remain attached to its original model.
Debugging and formatting lock tab/language changes. Every tab, including the
original, has a close action. Changed source/input/breakpoints require consent;
an actively running tab cannot close. Closing the last tab leaves an empty
workspace with a New tab button, rather than silently reopening the original.

Double-click a tab, press F2 on a focused tab or use **Rename current tab**.
Names persist across reload and project import/export without changing editor
identity or undo history. Use a filename stem; a matching extension can also be
entered. The current language supplies the final extension, including after
language switches. Names are limited to80characters; paths, control characters,
trailing dots and reserved device names are rejected with a visible error.
Duplicate display names are allowed; tab identity remains separate.
**Download current tab** saves exactly its current source as, for example,
`solution.py`. Navbar **Export project** remains the separate all-tab JSON
backup, including names and the empty/closed-original state.

Existing v1 projects need no new fields. New tabs use validated optional
`tabs` / `activeTab`, optional `name` and `primaryClosed` metadata in the same
project and storage key. Total portable
project size remains 2 MB; oversized saves/exports and new-tab creation report
an explicit error rather than writing an unimportable or truncated project.
Renaming also checks this limit before replacing the current name.
Export important work; browser-local storage is not a cloud backup.
Older builds do not understand additional tabs and can overwrite their metadata
on the same origin. Export before reverting, and avoid editing old and new builds
concurrently. Restoring an older application does not roll back stored projects.

## Resizing the workspace

Drag the thin divider between editor and output to change their widths. Drag
the bottom workspace edge to change their height. Inside output, drag above
the open debugger or above standard input to redistribute those sections;
console space adjusts while every pane keeps a usable minimum.

On narrow screens the editor/output divider changes editor height, and the
bottom divider changes output height independently. The editor follows its
actual available size. The open debugger scrolls as one section rather than
keeping variables trapped in an unrelated fixed-height box.

Separators are keyboard-focusable: use the appropriate arrow keys, Shift for
larger steps, Home/End for limits, and double-click to reset. Escape cancels a
current drag. Touch dragging uses the same controls. Unsupported/closed
debuggers have no active debugger-height divider.

Layout preferences use `cotg.layout.v1`, separate from source, inputs,
breakpoints and wallpaper state. Reload restores them; project exports do not
include device-specific layout. Malformed preferences and blocked saves show
explicit warnings; resizing never replaces a code project.

## Wallpapers

An unsubmitted image-link draft is separate from the applied wallpaper. A theme
image finishing in the background does not replace what you are typing.
**Apply wallpaper link** submits the draft; **Reset wallpaper settings** clears it.

The three-line navbar button opens a square, frosted native popover. Escape,
outside click or its close icon dismisses it. The controls remain inside the
viewport at 320px; the navbar wraps without horizontal page overflow.

**Default (theme)** follows the selected whole-site theme. The old stored
`website` and `editor` choices both resolve to that theme's default photograph;
the latter is migrated to Default; no redundant Follow theme option is shown.
Explicit built-in presets, custom images and No wallpaper are independent
background overrides, not alternate palette selectors.

Built-in images are cropped/downsampled WebP, never upscaled: the new Midnight
is **3200x1800** from its 3641x2913 original; the others are **3840x2160**.
Plum uses the owner's selected Julia Filirovska lilac
photograph, retaining its natural color and soft focus without extra recoloring
or synthetic blur. This supersedes both the initial mountain scene and the
intermediate muted-sky proposal. Built-ins are self-hosted:
selecting one does not contact Pexels.
Campfire uses the supplied `pexels-mikhail-nilov-6623922.jpg` (6000x4000),
superseding the earlier kettle photograph and brown/cream palette.
Sakura uses the supplied `pexels-tina-tinka-94970482-9207849.jpg` (6000x4000),
retaining its blue sky and blossom colors. The superseded supplied kettle image
remains receipted as `campfire-kettle.webp`, not a selectable theme.
All selected photographs are bundled under `public/wallpapers`, not downloaded
from Pexels while switching themes. A page-local decoded-image cache reuses
ready and in-flight built-in backgrounds during quick dark/light reversals.
The first load still requires the local host or deployed site to be reachable;
genuine missing/corrupt assets report errors rather than silently substitute.
Midnight now uses the supplied `pexels-jaqor-33820641.jpg`, superseding the
earlier supplied moon and star fields. Its account label comes from the
supplied Pexels filename; live photographer-page verification is not claimed.
Exact original/derivative dimensions, transforms and SHA-256 digests are retained
in [wallpaper credits](../public/wallpapers/credits.json).

<img src="../public/wallpapers/plum.webp" width="960" alt="Owner-selected soft-focus lilac blossoms used for the Plum Glass wallpaper" />

*The owner's exact selected lilac photo, cropped/downsampled for a 4K wallpaper.
Its natural color is retained; brightness is independently adjustable in the IDE.*

Each theme owns its brightness, glass transparency and text brightness,
including custom overrides, across selection changes and reload. Supplied
defaults (wallpaper/glass/text) are **Default: 80/98/+43**,
**DeepSeaFoam: 100/75/+44**, **Plum: 100/100/+8**,
**Sakura: 57/77/+200**, **Glacier: 88/100/+59**, and
**Light Academia only: 68/100/+200**. Named DeepSeaFoam is not Default.
Other themes retain their native defaults; separate profiles do not mean
inventing different numeric values where none were requested.

The other named themes' wallpaper brightness starts at **45%**, including
Harbor Daylight and Dark Academia. Its filter
belongs only to the fixed background image layer, never the editor, console,
controls or text. Zero makes the image black; **No wallpaper** restores gradients.
Forced-color mode hides photography and retains the interface.

Upload JPEG, PNG, WebP or AVIF files up to **20 MB**. The browser decodes the real
image, keeps its aspect ratio, caps its longest edge at 3840px without upscaling,
and stores one processed raster in IndexedDB. Nothing is uploaded. An HTTPS
image link instead displays directly from that host, without a referrer or a CORS
requirement; that host still sees the request and must permit image hotlinking.
Links must be credential-free and actually decode as images; they time out after
15 seconds. They are never evaluated as HTML or injected into CSS.

Wallpaper preferences use `cotg.wallpaper.v1`, separate from `cotg.workspace.v1`.
Project exports contain no wallpaper preferences, local files or image bytes.
Custom links save as URLs; local file bytes live only in `cotg.wallpapers.v1`
IndexedDB. Failed writes show session-only warnings, not a false saved state.
Malformed preferences remain untouched until an explicit reset. Failed loads
retain the previous displayed image, and stale asynchronous results cannot replace
a newer choice or undo a brightness change. **Reset wallpaper settings** restores
the current theme's three defaults and removes the stored custom file; other
themes' slider customizations remain. A blocked removal is reported.
Older shared-slider saves migrate into the currently selected theme only;
they are not copied onto every theme. Invalid nested profiles are protected
just like other malformed preferences. Default/supplied values continue to
follow future theme-default changes until that specific slider is customized.
These settings are browser/profile/site-local, not a cloud backup.

Photo credits and [Pexels License](https://www.pexels.com/license/):

| Preset | Photographer | Original photograph |
|---|---|---|
| DeepSeaFoam/default | Shreyaan Vashishtha | [Water foam on coast](https://www.pexels.com/photo/water-foam-on-coast-17512580/) |
| Harbor Daylight | aboodi vesakaran | [Close-up of a rope](https://www.pexels.com/photo/close-up-of-a-rope-19664323/) |
| Midnight | jaqor (Pexels account) | [Supplied blood moon](https://www.pexels.com/photo/33820641/) |
| Plum | Julia Filirovska | [Blooming lilac sprigs and flowers](https://www.pexels.com/photo/blooming-lilac-sprigs-and-flowers-on-wooden-table-7138374/) |
| Sakura | Tina Tinka | [Supplied blossoms and blue sky](https://www.pexels.com/photo/9207849/) |
| Dark Academia | sheep (Pexels account) | [Owner-selected open book, dried flowers and coffee](https://www.pexels.com/photo/1846422/) |
| Light Academia | ioanamtc (Pexels account) | [Owner-selected coffee photograph](https://www.pexels.com/photo/4346325/) |
| Campfire | Mikhail Nilov | [Supplied campfire in snow](https://www.pexels.com/photo/6623922/) |

Dark Academia uses a new immutable `dark-academia-reading.webp` asset so saved
theme selections load the replacement without reusing the old image URL.
Light Academia's image and both palettes are unchanged. Earlier Dark Academia
photographs and their original license receipts remain available for older
builds. The supplied filenames establish account labels and photo IDs;
this is not a claim of independent live photographer-page verification.

These are application backgrounds, not brand marks or a stock-photo distribution
service. [Exact image receipts](../public/wallpapers/credits.json) retain source
dimensions, transformations and original/derived SHA256 values.

## Editor tools

Actions use original SVG icons with accessible names, titles and keyboard focus,
not text buttons. The code-theme selector controls the whole-site families
described above. Dark Academia uses warm walnut,
parchment text, antique-gold keywords and sage strings; Light Academia uses a
parchment surface, sepia ink, burgundy keywords and olive strings. Light Academia
also uses Monaco's actual light widget base, not dark widgets over light colors.
Bracket-pair colors stay within each Academia palette rather than using the stock
neon yellow/blue sequence.
These palettes also style the website's windows, controls and matching backgrounds.
The optional exported setting preserves compatibility with old projects.

**Format** (Shift + Alt + F) uses real Prettier for JS/TS/PHP, Ruff for Python,
StyLua for Lua, SQL Formatter's SQLite dialect and ClangFormat for C/C++/C#/Java.
The PHP plugin targets PHP 8.2; StyLua parses Lua 5.4 with full AST verification.
A dedicated worker loads only the required tools;
formatting never executes the source or uploads it. Four-space/100-column styles
and LF output are requested, with a final newline for nonempty documents.
ClangFormat's C#/Java support is formatting, not Roslyn/JDT semantic refactoring.
Formatting is not a syntax/correctness guarantee.

Monaco applies minimal, undoable edits. Existing breakpoint decorations follow
their statements. A changed source version or cancellation rejects a late result
instead of replacing newer work. Worker lifetime is bounded to 30 seconds; source
and result each obey the 128,000-character limit. Parser, asset, timeout and
clipboard failures are visible and do not replace the source.

**Copy** formats the entire document, regardless of selection or viewport, and
writes plain Unicode text without modifying the editor. It needs browser clipboard
permission and a secure context (HTTPS or loopback). Windows clipboard APIs may
normalize LF to CRLF; this does not remove code or change its content.

Editor and console have separate native fullscreen controls with updated exit
icons; Escape exits. Fullscreen does not reset source, stdin, output or themes.
Browsers without the API show disabled controls rather than a pretend fullscreen.

## Run-error locations

Actual provider diagnostics are validated, limited to 20 and bound to the exact
language, source and model version used by Run. Matching locations create a Monaco
error marker, red whole-line highlight and source reveal. Edits and reruns clear
old markers; switching languages shows only that document's status. An error from
an older source version never annotates newly edited text.

Clang compiler errors and Python tracebacks retain real file coordinates. JS/TS
run in QuickJS using a separate native `std.loadScript` host, so the script keeps
its original filename/lines; TypeScript positions map through its generated
source map. This CLI otherwise prints uncaught errors but exits zero. The host
catches actual script exceptions, writes native stderr and exits nonzero; normal
`console.error`/`console.warn` output alone is not a failed run.

Roslyn's structured compilation coordinates are already one-based. For managed
exceptions, the host uses the actual user frame's IL offset and emitted portable
PDB sequence points when available: assembly loading alone did not add filenames
to this browser runtime's stack strings. These are debug-symbol locations, not
guesses based on searching for `throw` in the source.
PHP fatal/parse errors and Lua file errors use actual `/main.php`/`main.lua`
coordinates; SQLite uses its native reported statement line. Successful stderr
and PHP warnings do not create error markers. Process exits preserve real
status codes. At the output cap, the final failure message replaces only enough
trailing program output to remain visible within the same 64,000-character cap.

Infrastructure/linker errors, WASI traps, or exceptions without usable source
coordinates remain explicit console failures without an invented highlighted
line. This is not a universal runtime debugger. Java remains editor-only.

## Real debug sessions

**Debug is available for JavaScript, TypeScript, C, C++ and C#.**
Normal Run still uses the existing nine language providers. Python, PHP, Lua,
SQL and Java have no debugger; their Debug control remains disabled.

1. Click the glyph gutter or use F9 / the breakpoint button at the cursor.
2. Select Debug. With breakpoints it runs to one; without them it pauses at the
   first executable statement.
3. Use Continue, Step into or Pause. The highlighted source line is the next
   statement; variables come from the retained program's actual current scope.
4. Stop ends the session and removes its isolated context.

JavaScript and TypeScript are transpiled to ES5 with TypeScript source maps.
The debugger maps generated execution positions back to original document lines.
Interface-only lines, comments and other non-executable breakpoint lines produce
an explicit error instead of silently appearing to work. Polyfill implementation
nodes are not mapped onto fabricated user locations. Loops can revisit the same
breakpoint. This is step-into, not step-over, step-out, reverse debugging or a
native VM inspector.

Async/await, generators, modules, dynamic evaluation and timer-driven programs are
outside Debug's qualified scope. Newer APIs such as Promise, Map and Set are not
supplied. Transpilation does not create missing runtime APIs or native lexical
scope semantics: inspection shows the ES5 interpreter state, not the normal
QuickJS VM. Use normal Run for its supported modern programs.

### C# on real .NET

C# Debug compiles the original source first, then uses a self-hosted Roslyn
syntax/semantic rewriter to insert asynchronous source checkpoints. The
instrumented program still executes on the existing .NET WebAssembly runtime,
with native C# arithmetic, strings, arrays, exceptions and console input/output.
It is not translated into JavaScript or replayed to reconstruct state.
Synchronous top-level statements, ordinary/local functions, recursion, branches
and loops are supported. Calls between user methods are awaited so their actual
stack and locals survive a pause.

User async/await, delegates/lambdas, LINQ query syntax, custom constructors and
accessors, virtual/interface methods, ref/out/in/params parameters, unsafe code,
locks, goto and exception filters are outside this source-instrumentation mode.
Unsupported programs fail visibly and can still use normal Run.
The inspector captures definitely-assigned visible locals and parameters.
Primitive/string/array previews are bounded; custom objects show their type
without calling user getters or `ToString`. This is source-level step-into,
not the browser's native managed debug adapter.

### C and C++ educational interpreter

C/C++ Debug uses the pinned **JSCPP educational interpreter**, not the Clang
WebAssembly executable produced by normal Run. Functions, recursion, ordinary
loops, primitive types, arrays, pointers and basic `stdio.h` / `iostream` are
available. It does **not** implement full C17/C++17, STL containers such as
`std::vector`, user classes or arbitrary headers. The default C++ Run example
uses `vector` and therefore needs normal Run; use arrays for Debug. The debugger
panel's **Load C++ debug example** offers an array-based starter, with confirmation
before replacing code/breakpoints; it never silently rewrites your document.

The adapter exposes the actual parsed AST for executable-breakpoint validation
and inserts cooperative yields at the existing interpreter visitor boundary.
Even an empty `for(;;) {}` remains interruptible. It keeps the same generator,
memory cells, call frames and input cursor through Step/Continue. Locals exclude
the caller's frame; uninitialized JSCPP cells may be displayed as `NaN`.
Only the equivalent spellings `(void)` in zero-argument declarations and
`std::cout` / `std::cin` / `std::endl` are normalized, outside comments/strings
and without moving source coordinates. Unsupported syntax is an explicit error,
never a silent normal-Run fallback. User macros and conditional preprocessor
directives are rejected rather than presenting expanded coordinates as original
source locations; ordinary supported `#include` headers remain available.

For example, set a breakpoint on the `total +=` statement:

```cpp
#include <iostream>
int main() {
    int values[3] = {1, 2, 3};
    int total = 0;
    for (int i = 0; i < 3; i++) {
        total += values[i];
    }
    std::cout << total << std::endl;
    return 0;
}
```

The inspector shows up to 80 source-declared bindings, inner scope first.
Objects are shallow, bounded previews (two levels, twelve properties per object);
long strings/values are visibly abbreviated. Getters are labelled, never evaluated
to render a variable. Expressions, watch evaluation and property mutation are not
supported. Output/variable text uses text nodes, not HTML.

## Isolation, persistence and lifetime

The debugger is another terminable worker behind the existing opaque-origin
`allow-scripts` iframe and private MessageChannel. No `allow-same-origin`,
SharedArrayBuffer, execution server or source-upload API is added. Cooperative
operation batches leave the worker responsive to Pause, Continue and Step.

Source, language, reset, breakpoint changes and stdin are locked during debugging,
so displayed positions refer to the exact running source. Theme/export/Help remain
available; an approved import stops the old session before replacing its source.
Active execution has a **cumulative** 15-second budget across resumes; time spent
paused for inspection is excluded, not a way to reset the active allowance.
Startup still has a four-minute limit; output remains capped at 64,000 characters.
Browser memory still has no hard per-program quota.

Breakpoint positions follow Monaco decorations through edits, are stored per
document and travel in project exports. They are optional in the existing v1
format, so older projects still import. Invalid, duplicate or out-of-range points
reject before replacement. The limit is 1,000 per document.

Implementation: `src/main.ts`, `appearance.ts`, `debug-machine.ts`,
`debug-worker.ts`, `execution.ts`, `protocol.ts` and `workspace.ts`.
Dependency versions/notices: [runtime provenance](runtime-assets.md) and
`public/THIRD-PARTY-NOTICES.txt`.

These are checkout features until separately published. The original deployed
release is recorded in [deployment evidence](deployment.md); local browser
qualification is not proof that the public URL serves a new revision.

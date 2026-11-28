# Workspace appearance and debugging

The language selector displays a large self-hosted Devicon logo before the name;
the native keyboard-accessible selector and Java's editor-only status remain.
Pinned SVG sources/hashes and the retained MIT notice are in
[language-logo provenance](../public/languages/sources.json) and
[license](../public/languages/LICENSE). These are language identities, not
endorsements or a grant of trademark rights.

The editor and output windows now blur independently, with 60% editor tint and
approximately 50% coastal chrome tint instead of near-opaque stacked surfaces.
Wallpaper remains visibly transmitted through code, console and input; text and
controls are not faded. Square edges remain. Reduced-transparency preferences
restore opaque panes without blur; unsupported backdrop filtering also retains
opaque fallbacks. Fullscreen keeps its opaque reading surface.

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
Existing projects remain importable; new downloads are named `compilerotg.json`.
Old v1 saves/exports gain sample PHP/Lua/SQL documents only when those new
documents are absent. Existing source, stdin, active language, breakpoints and
editor palette are preserved. Explicitly malformed new documents still reject.
New language edits and inputs round-trip independently in the same schema.

## Minimal interface

The editor is the main view. The header contains project import/export, Help,
the theme button and an icon-only wallpaper hamburger. There is no hero, slogan, marketing section or descriptive
footer. Help holds secondary runtime/privacy guidance; actual failures remain
visible beside the workspace.

The centered header is a content-width, 52px strip rather than a full-width
navbar. Its controls remain directly available on narrow screens.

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

## Wallpapers

The three-line navbar button opens a square, frosted native popover. Escape,
outside click or its close icon dismisses it. The controls remain inside the
viewport at 320px; the compact brand switches to its accessible icon there.

**Follow website** is the default: the owner's ocean photo for DeepSeaFoam/default,
and their rope-and-dock photo for Harbor Daylight. Midnight, Plum Glass, Paper,
Dark Academia and Light Academia have additional matching presets. Selecting an editor palette alone still changes
only the code area. **Follow editor palette** explicitly opts the wallpaper into
those changes; manual wallpaper presets remain independent of both themes.

All seven bundled images are true **3840x2160** WebP, cropped/downsampled from a larger
original, never upscaled. Plum uses the owner's selected Julia Filirovska lilac
photograph, retaining its natural color and soft focus without extra recoloring
or synthetic blur. This supersedes both the initial mountain scene and the
intermediate muted-sky proposal. Built-ins are self-hosted:
selecting one does not contact Pexels.

<img src="../public/wallpapers/plum.webp" width="960" alt="Owner-selected soft-focus lilac blossoms used for the Plum Glass wallpaper" />

*The owner's exact selected lilac photo, cropped/downsampled for a 4K wallpaper.
Its natural color is retained; brightness is independently adjustable in the IDE.*

The brightness slider starts at **45%**, including in Harbor Daylight. Its filter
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
Follow website/45% and removes the stored custom file; a blocked removal is reported.
These settings are browser/profile/site-local, not a cloud backup.

Photo credits and [Pexels License](https://www.pexels.com/license/):

| Preset | Photographer | Original photograph |
|---|---|---|
| DeepSeaFoam/default | Shreyaan Vashishtha | [Water foam on coast](https://www.pexels.com/photo/water-foam-on-coast-17512580/) |
| Harbor Daylight | aboodi vesakaran | [Close-up of a rope](https://www.pexels.com/photo/close-up-of-a-rope-19664323/) |
| Midnight | Ivan Mudruk | [Stars at night](https://www.pexels.com/photo/stars-at-night-11566000/) |
| Plum Glass | Julia Filirovska | [Blooming lilac sprigs and flowers](https://www.pexels.com/photo/blooming-lilac-sprigs-and-flowers-on-wooden-table-7138374/) |
| Paper | Sahir Sujahudeen | [Aerial view of sand](https://www.pexels.com/photo/aerial-viewof-sand-2563810/) |
| Dark Academia | Pixabay | [Spiral staircase between bookshelves](https://www.pexels.com/photo/spiral-staircase-in-between-bookshelves-256477/) |
| Light Academia | Katia Miasoed | [Piles of books](https://www.pexels.com/photo/piles-of-books-19027156/) |

The Dark Academia photograph links to Pexels' [Creative Commons license
notice](https://www.pexels.com/creative-commons-images/); its exact notice URL
is retained separately in its receipt.

These are application backgrounds, not brand marks or a stock-photo distribution
service. [Exact image receipts](../public/wallpapers/credits.json) retain source
dimensions, transformations and original/derived SHA256 values.

## Editor tools

Actions use original SVG icons with accessible names, titles and keyboard focus,
not text buttons. The code-theme selector is independent of the website's two
coastal themes: Follow website, DeepSeaFoam, Harbor Daylight, Midnight, Plum Glass
and Paper, plus Dark Academia and Light Academia. Dark Academia uses warm walnut,
parchment text, antique-gold keywords and sage strings; Light Academia uses a
parchment surface, sepia ink, burgundy keywords and olive strings. Light Academia
also uses Monaco's actual light widget base, not dark widgets over light colors.
Bracket-pair colors stay within each Academia palette rather than using the stock
neon yellow/blue sequence.
These are editor palettes, not new global website themes; select Follow editor
palette in the hamburger to opt into their matching backgrounds.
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

**Qualified scope: JavaScript and TypeScript, synchronous ES5-compatible
programs, through a separate interpreter.** Normal Run still uses the existing
nine language providers. Python, C, C++, C#, PHP, Lua, SQL and Java do not gain debugging by
displaying markers; their Debug control is disabled.

1. Click the glyph gutter or use F9 / the breakpoint button at the cursor.
2. Select Debug. With breakpoints it runs to one; without them it pauses at the
   first executable statement.
3. Use Continue, Step into or Pause. The highlighted source line is the next
   statement; variables are read from the interpreter's actual current scopes.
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

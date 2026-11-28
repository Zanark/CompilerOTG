<p align="center">
  <img src="./public/brand/compilerotg-logo.png" width="960" alt="CompilerOTG: a gold OTG adapter with code brackets and a play symbol in its USB socket" />
</p>

*CompilerOTG logo: a brushed-metal OTG cuboid with a rose-copper collar,
small centered case etching and a recessed code/Run socket.*

# CompilerOTG

A browser-local coding workspace, built for static GitHub Pages hosting.

**Repository:** https://github.com/Zanark/CompilerOTG

**Open the IDE:** https://zanark.github.io/CompilerOTG/

[Build and deploy](https://github.com/Zanark/CompilerOTG/actions/workflows/pages.yml)
requires a clean dependency install, unit/foundation tests, runtime integrity
checks, a production build and real browser tests before publishing its Pages
artifact. Exact revision and live-site evidence are recorded in
[deployment and verification](docs/deployment.md).

**Run JavaScript, TypeScript, Python, C, C++, C#, PHP, Lua and SQL on your device.**
Monaco provides syntax highlighting, JS/TS semantic IntelliSense and labelled
snippet/word suggestions for the other languages. Includes supplied stdin,
console output, Stop, automatic execution limits, local autosave, portable
project import/export, and responsive light/dark themes.

Java is **editor-only; execution is unavailable** pending a compatible isolated
runtime. Scratch-like blocks are a future direction, not implemented.

An editor-first, square-edged frosted workspace in DeepSeaFoam/Harbor Daylight,
a compact navbar and sunrise/sunset switching that stays continuous when
interrupted. Real JS/TS breakpoints, pause, step and live
variables use a separate **synchronous ES5-compatible** interpreter lane, not the
normal Run engines. Icon-only actions, independent editor themes,
language-aware Format, full formatted Copy, separate editor/console fullscreen
and source-bound run-error highlights are included.
The navbar hamburger opens wallpaper controls: seven self-hosted **4K**
backgrounds, image-only brightness, and your own image file or HTTPS link.
Your supplied ocean/harbor photos follow the website theme; Plum uses your
selected soft-focus lilac photograph, with its natural colors preserved.
**Dark Academia** adds walnut, antique gold and sage editor colors;
**Light Academia** pairs parchment, sepia and burgundy, each with a matching
library/book wallpaper.
See [workspace and debugging](docs/workspace.md).

**Project Kanban:** https://github.com/users/Zanark/projects/16/views/1
(private; sign in as an authorized Project collaborator).

## The OTG idea

OTG means **On-The-Go**. The brand takes its shape from the compact USB adapter
below: a small connector that makes two things work together. The original logo
turns its socket into code brackets and a Run symbol, with parallel-sided
champagne-gold faces, brushed-metal reflections and a silver connector.
A satin rose-copper collar separates the gold and silver and remains visible
against the dark background without a white outline. Centered `CompilerOTG`
lettering is etched into the gold case, enlarged 2.5x from the first etch.
The existing wordmark is preserved. The website keeps its minimal
DeepSeaFoam / Harbor Daylight design.

<p align="center">
  <img src="./docs/assets/otg-usb-reference.png" width="300" alt="Owner-supplied reference photograph of a gold USB OTG adapter" />
</p>

*Owner-supplied OTG reference, preserved unchanged. It is the design inspiration,
not the brand logo; the logo is newly generated artwork, not a crop of this photo.*

The navbar and favicon share a compact image derived directly from the logo's
device artwork, preserving its proportions and materials rather than using a
separate redraw. [Logo artwork](public/brand/compilerotg-logo.png) ·
[Transparent device](public/brand/compilerotg-device.png) ·
[Textured device SVG](public/brand/compilerotg-device.svg) ·
[Shared compact mark](public/favicon.svg) · [Reference photograph](docs/assets/otg-usb-reference.png).

## Runnable languages

All nine options execute locally in the browser; no execution service is used.

| Language | Engine | Supplied input |
|---|---|---|
| JavaScript | QuickJS / WASI | `prompt()` or `readLine()` |
| TypeScript | TypeScript transpilation, then QuickJS | `prompt()` or `readLine()` |
| Python | CPython 3.11 / WASI | `input()` or `sys.stdin` |
| C | Clang 8 / WASI, C17 | Standard input |
| C++ | Clang 8 / WASI, C++17 | Standard input |
| C# | Roslyn / .NET WebAssembly | `Console.ReadLine()` |
| PHP | PHP 8.2 CGI / WASI | `php://input` request body |
| Lua | Lua 5.4 / Wasmoon | `io.read()` |
| SQL | SQLite / WASI | Editor statements; fresh database each Run |

PHP, Lua and SQL include actual language-aware formatters, full formatted copy,
snippets and native error-line highlights where the engine reports a location.
Java remains available for editing/export only, not execution.

## Use the IDE

1. [Open CompilerOTG](https://zanark.github.io/CompilerOTG/) and select a language.
2. Edit the example and supply input if needed, then select **Run**.
3. Use **Format**, **Copy** or each pane's fullscreen icon as needed. Export your
   project to keep a portable backup; local autosave stays in this browser.

Breakpoints, stepping and variable inspection are available only in the
separate JS/TS Debug mode. See [workspace and debugging](docs/workspace.md).

## Run locally

```powershell
npm ci --ignore-scripts
npm run dev
```

Use Node.js 22.12+ or a newer supported LTS. Production output is a static
`dist` directory; `npm run build` verifies vendored runtime assets before building.
GitHub serves files, not submitted programs. No execution server, account,
source-upload API or API key is needed.

## Know the limits

Console programs only: no DOM, Node.js, arbitrary native libraries or package
installation. Python uses CPython 3.11; C/C++ use Clang 8 with C17/C++17;
C# uses Roslyn/.NET WebAssembly; Lua uses the real Lua 5.4 VM. PHP 8.2 uses a
CGI build: the input panel is a request body read with `php://input`, not CLI
`STDIN`. SQL uses SQLite with a fresh in-memory database each Run, supports
tables/inserts/queries and does not consume stdin. These are actual local
engines, not server calls or sample-output simulations.

PHP, Lua and SQL include syntax/snippets, genuine language-aware formatting,
full formatted copy and native source-error locations where reported. They do
not add semantic language servers or breakpoint debugging.
Runtime downloads are substantial, particularly
on first use. Execution stops after 15 seconds, startup after four minutes;
combined displayed output is capped at 64,000 characters.

Disposable opaque-origin contexts protect the editor's saved workspace, but
browser memory has no hard per-program quota. **Do not run untrusted code or
enter secrets.** Local saves are not cloud backups: export important work.
See [product boundaries](docs/product.md) and [runtime notices](docs/runtime-assets.md).

## Start here

- [Contributor contract](AGENTS.md)
- [Documentation guide](docs/README.md)
- [Development workflow](docs/development.md)
- [Product boundaries and open decisions](docs/product.md)
- [Workstream index](TODO/00_INDEX.todo)
- [GitHub tracking and recovery](docs/github-tracking.md)

## Local checks

Python 3.11+ is needed for foundation/tracking checks, not browser execution.

The nine-language release passed **15 unit tests**, **24 foundation checks**,
**364 runtime-asset integrity checks** and **61 browser tests** in CI.
All **61 browser tests also passed against the live HTTPS site**.
Exact source revisions, workflow runs and deployment identities are retained in
[deployment and verification](docs/deployment.md); these results do not imply
universal browser support or human acceptance.

```powershell
python -m unittest discover -s tests -p "test_*.py"
npm run test:unit
npm run build
npx playwright install chromium
npm test
```

By default browser tests own a disposable production preview on port 4173.
If that port serves a protected user preview, set `LIVE_URL` to an explicitly
chosen candidate instead of stopping it. See the
[development guide](docs/development.md) for ownership and live verification.
Publication evidence is recorded separately from local checks in the
[delivery workstream](TODO/06_PAGES_DELIVERY.todo).
See [deployment and verification](docs/deployment.md) for the published revision.

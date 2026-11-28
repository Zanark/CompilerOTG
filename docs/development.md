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

The runner's CSP explicitly permits the deployed Pages origin and loopback
ports 5173/4173/4175/4177. The latest exact loopback origin is the language-expansion
candidate lane while the three older snapshots are protected; no wildcard local origins
or sandbox permissions were added. A custom host requires a deliberate CSP update. Vite serves
development/preview assets with CORS for the opaque-origin runner. Production
hosting must also return CORS headers on JS/WASM assets.

## Architecture

```mermaid
flowchart TD
    A[Monaco and per-language documents] --> B[Validated execution request]
    B --> C[Disposable opaque-origin iframe]
    C --> D[WASI worker: JS / TS / Python / C / C++ / PHP / SQL]
    C --> E[Roslyn and .NET worker: C#]
    C --> F[Separate JS/TS ES5 debugger worker]
    C --> I[Lua 5.4 worker with native stdio]
    D --> G[Private channel: bounded output and status]
    E --> G
    F --> G
    I --> G
    G --> H[Console; context removed on completion or Stop]
```

`src/languages.ts` defines the supported documents and samples;
`src/workspace.ts` validates portable state; `src/execution.ts` owns context
lifetime/timeouts. Providers never access Monaco or persisted workspace state.
`src/runner.ts` is the bridge; `src/protocol.ts` is the shared boundary.
Future block editing should produce ordinary source rather than bypass it.
See [workspace and debugging](workspace.md) for breakpoint/source-map behavior,
the cumulative active-time budget and the separate ES5 debugging boundary.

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

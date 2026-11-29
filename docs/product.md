# Product contract

## Selected scope

CompilerOTG is a static GitHub Pages IDE. The visitor edits, compiles and
runs console programs on their own device. GitHub serves files; it does not
execute submitted programs. No code-execution server, account or API key is used.

The owner initially selected JavaScript, TypeScript, Python, C, C++, C# and Java.
After actual browser qualification, the owner approved a six-executable-language
release with Java clearly editor-only until its isolation issue is solved.
The subsequent language expansion adds PHP, Lua and SQLite to the executable
set without changing that Java boundary.
The first release includes real Monaco editing, suggestions, source diagnostics where
available, input/output, Run/Stop, per-language local autosave, project
import/export and a responsive light/dark interface.

The current checkout adds a minimal square-edged, frosted Material Design
workspace using DeepSeaFoam / Harbor Daylight, a sunrise/sunset theme control
and real JS/TS, C#, C and C++ debugging. C# uses real .NET source checkpoints;
C/C++ uses a separate educational interpreter, not full Clang binary debugging.
Marketing/introductory sections are removed. Runtime
guidance belongs behind Help, not in an always-visible information wall.
See [workspace and debugging](workspace.md) for the exact supported subset;
local implementation is separate from the published release.

Scratch-like block composition is an explicit **future direction**, not a
first-release feature. Runtime providers and editor documents are separate so a
future block editor can generate source through the same execution protocol.
This does not commit to a block format, extra languages or a package ecosystem.

The [DSA workbench](dsa.md) adds original language-aware source building blocks,
not visual blocks or an external plugin system. Its 24 specific contracts and
130 native variants follow the active file; 122 are executable here and eight
Java templates remain editor-only. Unsupported combinations are explicit.
Recognition cues and editable examples help compose a solution; selecting a
pattern does not prove that the problem satisfies its assumptions.

## Completion is not uniform

JavaScript and TypeScript use Monaco's semantic language services. Other
languages initially offer curated snippets plus document-word suggestions and
syntax highlighting. They do **not** have semantic type-aware completion or a
language server. Compiler diagnostics appear after Run. Do not market these
different capabilities as identical IntelliSense.

## Runtime boundaries

| Language | Browser provider | First-release boundary |
|---|---|---|
| JavaScript | WASMEdge QuickJS through Runno WASI | Console JavaScript, not browser DOM or Node.js |
| TypeScript | TypeScript transpilation then QuickJS | Editor type diagnostics; no npm/module resolver |
| Python | CPython 3.11.3 through Runno WASI | Standard library available in the bundled filesystem; no pip |
| C / C++ | Clang 8.0.1, wasm-ld and WASI libc/libc++ | C17/C++17 console programs; not a native OS |
| C# | RoslynWeb, Roslyn 5 and .NET 10 WebAssembly | Browser-compatible managed console programs; not arbitrary .NET/NuGet |
| PHP | PHP 8.2.0 CGI through Runno WASI | Request-body input via `php://input`; not PHP CLI, a server or Composer |
| Lua | Official Lua 5.4 VM through Wasmoon 1.16.0 | Native `io.read/write`, supplied stdin and virtual files; no host OS or luarocks |
| SQL | SQLite WASI CLI | Fresh in-memory database per Run; bundled SQLite dialect, not a database server |
| Java | No active runtime | Editing/export only; Run is disabled |

The nine executable providers have actual browser execution coverage.
The delivery ledger records qualification and publication separately.

Input is supplied before Run and ends at EOF. Use normal language input APIs;
JavaScript/TypeScript expose `prompt()` and `readLine()` with one supplied line
per call. This is not a live interactive terminal.
PHP receives the supplied bytes as a CGI POST body; use
`$in = fopen("php://input", "r"); fgets($in);` or
`file_get_contents("php://input")`, not `STDIN`/`php://stdin`. CGI response
headers are removed before displaying the body, which remains plain text even
when the program prints HTML. Native PHP errors are retained through a private
virtual error log because this WASI build cannot duplicate stderr.
SQLite reads the editor's actual `/main.sql` with batch/bail behavior, supports
ordinary DDL/DML/queries and discards all database changes after Run. Nonempty
stdin is an explicit error, never silently ignored. There is no persistent SQL
database, remote connection or SQL breakpoint debugger.

## Limits, privacy and failures

Each execution uses a disposable sandboxed iframe with **only** `allow-scripts`,
not `allow-same-origin`. C#/WASI/Lua execution happens in terminable dedicated
workers created inside that opaque-origin frame. A private MessageChannel carries input and bounded
text output; the main editor never evaluates submitted JavaScript.

WASI programs receive a virtual filesystem and no network/DOM imports. C#
has broader runtime APIs: the opaque origin protects IDE storage, and a
runner CSP limits script/network hosts to the deployed site, exact local
development origins. These controls are defense in depth, not
a proof that arbitrary hostile code is safe. Browser/runtime vulnerabilities
and resource exhaustion remain possible. Do not run untrusted code.

Startup/compilation is limited to four minutes; active execution to a cumulative
fifteen seconds. Debug inspection time while paused is excluded.
Combined displayed output is limited to 64,000 characters, source to 128,000,
and stdin to 64,000. Browser memory is **not** a hard per-program quota.
Timeout, Stop or completion destroys the execution context and its state.

Workspace data is browser-local, profile/origin-specific, unencrypted and not
cloud-synchronized. Exports are explicit downloads. Blocked storage, corrupt
saves, failed imports, compiler diagnostics and runtime download errors must be
visible, never silently reported as success.

WASI and C# compiler assets are served with the site. No Java runtime or
CheerpJ CDN assets are loaded in this release. There is no
source-upload execution API. Runtime programs with network-capable APIs should
still be treated as untrusted; do not enter secrets.

## License and publication authority

The owner explicitly approved **CheerpJ Community for this personal/educational
project**, required attribution and documented CDN/licensing limits. That
integration was deferred when its CDN transport stalled in the isolated runner.
Any future activated CheerpJ integration must credit "Built with CheerpJ".
The earlier approval does not establish an unrestricted
commercial license or permission to self-host CheerpJ; re-evaluate licensing
before changing the use case. See [official licensing](https://cheerpj.com/docs/licensing).

The owner authorized coherent verified commits, push, Pages configuration and
live-site verification. No hosted PAT, analytics, recurring automation, paid
license purchase or external execution service is authorized.

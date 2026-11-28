# Runtime assets and notices

Runtime binaries are dependencies, not project-generated "compiler" mocks.
They are vendored so a Pages build does not depend on expiring GitHub Actions
artifacts or a mutable remote compiler deployment. Cold downloads are large;
providers load only the selected language. Browser HTTP caching can reduce
later downloads; offline availability is not guaranteed.

Git preserves the runtime tree as exact bytes through `.gitattributes`; do not
normalize vendor line endings or trim upstream notices. The build-output ignore
is root-anchored so the dependency's nested `roslyn/dist` remains versioned.
Initial release review compared all 357 manifest entries with staged Git blobs,
not only working-tree files. The PHP/Lua/SQLite expansion independently verifies
all 364 committed runtime blobs and all 44 additional notice/source receipt
entries, not only their working-tree copies.

## Runno WASI family

`public/runtimes/wasi/PROVENANCE.json` records exact fetched URLs, sizes and
SHA-256 digests. `scripts/fetch-wasi.mjs` is an explicit maintainer acquisition
tool, not a build/install step. Re-running it updates the dependency snapshot
and requires review, notices, browser qualification and a new commit.

The binaries are from Runno's published language distribution:
<https://github.com/taybenlor/runno>. Their upstream families are WASMEdge
QuickJS, VMware WebAssembly Language Runtimes CPython 3.11.3, and binji's
wasm-clang Clang 8.0.1/WASI sysroot. No universal modern C++ library or package
manager is implied. Third-party license notices accompany these assets.

Our own worker orchestration uses the MIT-licensed `@runno/wasi` package and
MIT-licensed tar tooling. Compile/link arguments follow the published Runno
command configuration, without running its SharedArrayBuffer-dependent host.

## PHP, Lua and SQLite expansion

`public/runtimes/wasi/ADDITIONAL-PROVENANCE.json` records the newly acquired
PHP **8.2.0 CGI** and SQLite WASI binaries from Runno, plus the vendored Lua
WASM copied from exact `wasmoon` **1.16.0**. Acquisition is explicit:
`node scripts/fetch-wasi.mjs --additional`; existing compiler acquisitions and
their original provenance are unchanged. Wasmoon always loads this self-hosted
asset, never the package's default unpkg URL.

The PHP build is not CLI PHP: WASI `dup` cannot open `php://stdin` or duplicate
stderr. Native CGI input uses a byte-counted POST body read as `php://input`.
The console extracts the CGI response body with a bounded header parser; native
errors go through a virtual PHP error log, not fabricated diagnostics. Lua uses
the actual Lua 5.4 VM with native byte-oriented `io.read/write`/stderr/EOF and
real exit statuses. SQLite executes the editor file against a fresh in-memory
database with batch/bail flags; nonempty stdin rejects explicitly.

New exact formatters are `@prettier/plugin-php` **0.26.0** (browser standalone,
PHP 8.2 target), `@johnnymorganz/stylua` **2.6.0** (official web WASM, Lua 5.4
and full AST verification), and `sql-formatter` **15.10.0** (SQLite dialect).
These run through the existing bounded formatting worker, not a remote service.
Ruby was not selected: its Prettier plugin alone needs an external Ruby process,
which would not satisfy this static browser-local formatting contract.

`node scripts/fetch-runtime-licenses.mjs --additional` retains original
package/component notices and their source/hash receipt under
`public/licenses/additional`. The complete PHP 8.2.0 source, upstream WASI
build/patch recipe snapshot and StyLua 2.6.0 covered source are downloadable as
gzip-compressed `.tar.bin` archives under `public/runtimes/licenses`; these are
not loaded during normal execution. PHP's bundled libmbfl source and LGPL
notice are retained, alongside PHP/Zend and other component notices.
The recipe snapshot is upstream WLR revision
`6e7674cf52edb8299bf34d4f7cb0a385c6ff728d`; this is source availability, not a
claim that the acquired binary was locally reproduced from that revision.
Lua's upstream copyright, SQLite's dedication/WASI adapter notices, StyLua's
MPL-2.0 and the required PHP acknowledgement are indexed in
`public/THIRD-PARTY-NOTICES.txt`.

All fifteen new lockfile tarball URLs use public npm with original versions and
integrities unchanged; installs used `--ignore-scripts`. Hosted clean restore
for these additions passed exact workflow `46091882702` at application `b0bf809`,
followed by all 61 hosted and all 61 actual live browser cases. Public downloads
of all seven new runtime/provenance/source files match their committed hashes.
The previous release's restore was not used to qualify new packages. Vite's optional Node
`module`/`fs`/`path` externalization warnings are not hidden by shims: real
browser execution/formatting qualifies the selected web paths.

## RoslynWeb

Source: <https://github.com/wieslawsoltes/RoslynWeb>.
Exact upstream revision: `c19ad8ee486e59061514697f8b63755cb6f1d300`.
The original `roslynweb-source-and-wasm` artifact was acquired from Actions run
`34695832959`, artifact `10298926066`. It is not downloaded during ordinary
builds, and its future expiry does not affect checked-in assets.

Only the browser `src`, `_framework`, license notices and scheduling-adaptation
record were retained. No upstream scripts were executed on the development
host. See `public/runtimes/roslyn/LICENSE`,
`public/runtimes/roslyn/THIRD-PARTY-NOTICES.md`, bundled `licenses`, and
`dist/browser-adaptation.json`. Roslyn's single-thread scheduling adaptation
means this is not byte-for-byte unmodified upstream Roslyn.

The browser bridge is MIT; .NET/Roslyn and other included components retain
their upstream licenses. The dependency manifest records exact retained bytes.
Do not silently pull a newer Pages deployment in place of these assets.

## Separate debugger dependencies

The current checkout adds `js-interpreter` **6.0.2** and
`@jridgewell/trace-mapping` **0.3.31** as exact direct dependencies. The former
supplies the actual cooperative ES5 interpreter; TypeScript **5.9.3** produces
ES5 and source maps, and the latter maps pause locations back to JS/TS source.
This does not replace the ordinary Run providers.

The new source-map transitive dependencies are `@jridgewell/resolve-uri`
**3.1.3** and `@jridgewell/sourcemap-codec` **1.6.0**; the interpreter also
resolves `minimist` **1.2.8**. Exact versions and integrity values remain in
`package-lock.json`. Package license texts and Acorn attribution are retained
under `public/licenses`; `public/THIRD-PARTY-NOTICES.txt` indexes provenance.
No dependency install scripts were run.

Five developer-feed tarball URLs were normalized to public npm without changing
versions or integrities. Their initially blocked local public-registry checks
were superseded by the successful clean hosted restore in release `414c3ad`.
That result does not qualify subsequent new dependencies.

Vite reports `vm` externalized from the interpreter's optional Node regex
fallback. The browser worker path was exercised in actual browser qualification;
no fake `vm` shim or weakened sandbox was introduced.

### C/C++ and C# debugging

The JSCPP bundle is pinned to upstream gh-pages revision
`76e3534f04abf9c2547aa73ddca275e8935bed38`, not a claim that the npm
package is byte-identical. `public/runtimes/jscpp/provenance.json` records its
original URL and SHA256. The original bundle and MIT license are retained.
`tools/build-cpp-debugger.mjs` creates `JSCPP.debug.js` by exposing the already
parsed AST on the debug session, with exactly one hash-guarded replacement.
Our TypeScript adapter adds statement/scheduling yields to the real visitor.
Normal C/C++ Run continues to use the unchanged Clang/WASI provider.

Bundled lodash identifies itself as 4.17.20 and core-js as 2.6.11. Original
MIT/BSD/ISC component-family notices and exact notice URL/hash receipts are retained
under `public/licenses/cpp-debugger`, including PEG.js, pegjs-util, printf,
Babel/regenerator and Browserify support. Other old bundled resolutions cannot
be reconstructed from the minified distribution and are not asserted as exact
versions. `python scripts/fetch-debugger-notices.py` is an explicit acquisition
tool, never an install/build hook.

`public/runtimes/debug/CompilerOTG.Instrumentation.dll` is our own generated
Roslyn source rewriter, built from `tools/csharp-debugger` with SDK 10.0.115
and matching Roslyn 5.0 metadata. It references the existing browser framework;
it does not redistribute another compiler/runtime or patch vendor Roslyn.
The checkpoint helper remains ordinary bundled source in
`src/csharp-debug-runtime.cs`. See [rebuild instructions](development.md).

## Browser formatter dependencies

Exact direct packages are Prettier **3.10.1**, `@wasm-fmt/clang-format`
**23.1.1** and `@wasm-fmt/ruff_fmt` **0.15.20**. Only the matching formatter
and its WASM/plugins load in a dedicated worker when requested. Java's formatter
does not enable Java execution. Installs used `--ignore-scripts`; no upstream
build script was executed on this machine.

The clang wrapper's release `v23.1.1` CMake source pins the LLVM **23.1.1**
source archive (SHA256
`ebe9be46fe8756d58c5b198ffad0fa2a766257add81a4dc52179bfacc7888ee6`).
The Ruff wrapper's `v0.15.20` Cargo manifest and lock pin Ruff tag **0.15.20**,
revision `f82a36b6baf8c0547a17bbde6c0d927ccd45d938`.
These are reviewed upstream build references, not a claim of a local reproducible
WASM rebuild.

Original package license bytes, Prettier's third-party notices and the complete
corresponding LLVM/Ruff upstream license files are retained in `public/licenses`
and indexed by `public/THIRD-PARTY-NOTICES.txt`. The upstream license Git blobs
are LLVM `fa6ac540007032cbd0ec772a1c72e6cb5527a4fe` and Ruff
`655a0c76fc5539b2f8e63b673741a5fd0e0c5799`.

The three formatter lockfile tarball URLs were normalized to public npm with
versions/integrities unchanged. The clean hosted restore in release `414c3ad`
subsequently qualified these packages; the earlier local TLS/transport failure
is historical, not a current blocker for those already published versions.

## Deferred Java / CheerpJ investigation

The attempted Java integration used CheerpJ **5.0** from its official CDN.
It stalled under the required opaque-origin runner. The owner approved shipping
six executable languages with Java explicitly unavailable. The failed provider,
its storage shim and CDN CSP permissions are not shipped; Java documents remain
editable/exportable. No CheerpJ assets are copied into this repository or loaded.

The owner approved Community use for this personal/educational project.
If a future verified integration activates CheerpJ, include visible
**Built with CheerpJ** attribution and a
[licensing](https://cheerpj.com/docs/licensing) link. Commercial/business use
and self-hosting have different terms; approval here does not purchase either.

Do not silently enable same-origin access to make this provider work. A future
provider must preserve workspace isolation and qualify actual compiler/input/
output, cancellation, licensing and network behavior before advertising Java.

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
not only working-tree files.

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

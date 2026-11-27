# 01: Browser-local execution and explicit Java deferral

Status: accepted for the initial release, November 28, 2026.

## Context and decision

The owner requested a static GitHub Pages IDE with real online execution and
autocomplete, initially naming seven languages. Pages serves files rather
than executing programs, so compilation/execution runs on the visitor's device.

Use Monaco/Vite/TypeScript for editing and static delivery; synchronous WASI
inside disposable workers for JS/TS/Python/C/C++, and Roslyn/.NET WebAssembly
inside a dedicated worker for C#. An opaque-origin sandbox and private channel
separate each run from saved editor state. Vendored, checksummed compiler
assets keep deployment independent of expiring build artifacts.

Do not assume Runno's SharedArrayBuffer-dependent default worker is required:
the selected synchronous worker integration uses supplied stdin without
custom COOP/COEP headers. No source-upload execution API was selected.

## Java qualification changed release scope

The owner approved CheerpJ Community for personal/educational use with required
attribution and licensing/CDN limits. The attempted provider loaded but stalled
under inherited opaque-origin isolation. Same-origin access was not enabled to
make it appear working.

The owner then explicitly selected: "Publish the verified six-language IDE;
keep Java clearly unavailable until its isolation issue is solved."
The failed provider, Java-only storage shim and CDN permissions were removed.
Java documents remain editable/exportable, with Run disabled. Track follow-up
in [cotg-07](../../TODO/07_JAVA_RUNTIME.todo).

## Consequences and revisit conditions

Runtime downloads are large. C/C++ target the retained Clang 8/C17/C++17
toolchain; the application is not a full native/package environment.
JS/TS semantic IntelliSense is distinct from other languages' snippet/word
suggestions. Blocks are deferred rather than simulated.

Revisit Java after demonstrating actual isolated compiler/input/output,
cancellation, bounds and recovery in both local and hosted browsers.
Revisit runtime assets through explicit acquisition, license/integrity review
and browser qualification. These are project decisions, not universal runtime
or licensing conclusions. Evidence: browser tests, runtime notices and the
[published delivery record](../deployment.md).

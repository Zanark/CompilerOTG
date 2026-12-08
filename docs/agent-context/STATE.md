# Public project state

Last reviewed: 2026-12-08.

## Current focus

The owner is retiring the entire local checkout and will use only
[the published GitHub Pages IDE](https://zanark.github.io/CompilerOTG/).
The published site does not depend on a local preview process or this checkout.
Deleting a checkout does not delete the GitHub repository or Pages deployment.
No agent-performed deletion, new recovery copy or completed private backup is
part of the retirement handoff.

The owner specifically requires a redacted agent-context edition to be pushed.
Ignoring the private original alone did not satisfy that request. This public
four-file edition corrects that omission without publishing private history.
See [cotg-90](../../TODO/90_REDACTED_AGENT_CONTEXT.todo) for completion evidence;
exact commit publication is recorded in its linked issue.

## Last independently checked delivery

- Remote `main` and the clean checkout matched
  `a633508ef523e03083f0e076a0e4b3f69733527b` before this continuity edition.
- [Exact-commit workflow 48010022399](https://github.com/Zanark/CompilerOTG/actions/runs/48010022399)
  completed successfully; the Pages entry returned HTTP 200 on December 8.
- That source added cleanup/privacy documentation and one foundation regression,
  not application/runtime/media changes. All 25 foundation/tracking checks passed.
- [Retirement receipt](https://github.com/Zanark/CompilerOTG/issues/88#issuecomment-7509884793)
  records the hosted-only handoff. It is not a new browser-runtime acceptance run.

For the earlier application release, source
`4fbbf6fa15981cff4bedffe4a51bfeff9e13916e` passed the 236-case hosted suite
in workflow 46457477930 with successful Pages deployment. Its application
artifact matched the preceding feature release; 61 additional deployed-HTTPS
cases qualified those same application bytes. Do not relabel that as 236
actual-HTTPS cases or a fresh later run. See
[the original publication receipt](https://github.com/Zanark/CompilerOTG/issues/87#issuecomment-7284588140).

## Runtime and product boundaries

Nine executable options: JavaScript, TypeScript, Python, C, C++, C#, PHP, Lua
and SQLite. Java remains editor/export-only; Run is disabled. A previous
CheerpJ integration failed isolation qualification. Do not silently enable it.
Scratch-like editing remains deferred, not a shipped feature.

The static site serves compiler assets; visitor code executes in browser-local
isolation, not on GitHub servers. Browser profiles/origins own projects,
checkpoints, snippets and appearance. They are not Git-synchronized. Export
needed source before clearing browser storage; a clone cannot recover it.
The [product contract](../product.md) defines provider/debugger/input limits.

## Resume and open work

No new application feature or local preview is requested by checkout retirement.
This redacted edition is the public resume point; consult the linked cotg-90
issue for its exact publication receipt. Deferred Java remains tracked by
[cotg-07](../../TODO/07_JAVA_RUNTIME.todo); do not mark it executable.

Before any later runtime change, establish separate stable-use and development
files, browser profiles/storage, backends and exclusive resources. Different
ports alone do not prove isolation. Never reload or automate the owner's active
browser without explicit coordination. Historical local-server notes are not
evidence of a currently running process.

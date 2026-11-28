# GitHub Pages delivery

Canonical Pages address after the owner-requested repository rename:
<https://zanark.github.io/CompilerOTG/>.
Hosting uses GitHub Actions, enforced HTTPS and no hosted PAT.

## Nine-language expansion

The PHP/Lua/SQLite expansion is published from application
`b0bf80944d97e490191f16b52d2119d87a61dc55`.
[Exact workflow 46091882702](https://github.com/Zanark/CompilerOTG/actions/runs/46091882702)
passed clean public npm restore, 15 unit tests, 24 foundation checks, 364 runtime
hashes, strict production build and all 61 Chromium browser cases, including
the 19 new language cases. Successful Pages deployment **8122487499** was
independently matched to that exact source and the canonical HTTPS URL.

All **61 browser cases also passed on the actual live site** in a disposable
Edge profile. These include native PHP/Lua/SQLite execution, Unicode/input/EOF
or fresh database state, native error lines and exits, genuine formatting,
undo/full formatted copy, snippets, Stop, automatic timeout, output-limit
explanations and recovery, plus the existing editor/debugger regression.
The public manifest and all seven new runtime/provenance/source-archive files
match exact committed bytes; the original logo remains unchanged.
Java remains editor-only. Original issue 15 and its existing Kanban card are
completed; a full repeat verifies 15 no-ops, 14 Done and Java Open/Backlog.
The three protected local previews were preserved; only the separate mutable
test helper was stopped. Passing checks do not imply owner aesthetic approval.
See [the language workstream](../TODO/16_MORE_LANGUAGES.todo).

## Previous CompilerOTG application

The owner authorized publishing the latest CompilerOTG branding, coastal UI,
debugger and editor tools on November 28, 2026. Application source is
`414c3ad7b8ea605bea00ba8bfd9ff795b33f2766`. Exact
[workflow 46086501958](https://github.com/Zanark/CompilerOTG/actions/runs/46086501958)
passed clean public npm restore, 12 unit tests, 24 foundation cases,
357 runtime hashes, strict production build and all 42 Chromium browser cases.
Pages deployment **8121786976** was independently verified successful at that
same SHA and the canonical HTTPS URL.

All **42 browser cases also passed on the actual live site** in a disposable
Edge profile: brand and legacy project compatibility, both coastal themes,
JS/TS breakpoints/step/locals and cumulative timeout, seven-language formatting,
full Unicode formatted clipboard copy, both pane fullscreen controls, actual
source-error locations, six executable runtimes, Stop/recovery and mobile fit.
The user's running local previews and browser data were not driven or replaced.
Subsequent documentation/tracking commits do not change this application source.

The initial source `6f77f5b` failed two hosted browser cases; deployment was
correctly skipped. One palette assertion raced tokenization. Continue also
optimistically reported Running before its worker acknowledgement, allowing a
virtual clock to advance too early. Rendering checks now await actual tokens,
and Resume stays transitional until the real running event. No timeout budget,
expected palette or isolation boundary was weakened. See
[the release workstream](../TODO/15_COMPILEROTG_RELEASE.todo).

Before this release, an actual HTTP check returned 200 at the renamed address
with the previous CompilerOnTheGo title, and 404 at `/CompilerOnTheGo/`.
That observation qualified address behavior, not deployment of new source.

## Previously verified application revision

Application source: `c6b688718f0763cf88c6e6ac1b8ea991ff2cfb14`.
[Exact successful workflow](https://github.com/Zanark/CompilerOnTheGo/actions/runs/46068767504).
GitHub Pages deployment ID: `8119447805`, read back at that exact SHA.
Subsequent documentation/tracking commits do not change this application source.

On November 28, 2026, the workflow restored dependencies from the public npm
registry, passed three unit cases and 24 foundation/tracking cases, verified
357 runtime assets, built production output and passed all 16 Chromium browser
cases before deploying that artifact.

After deployment, all 16 cases also passed against the actual public URL in a
disposable Edge browser. This includes real execution/input for JS, TS, Python,
C, C++ and C#; semantic JS completion; persistence; import/export; explicit
Java unavailability; Unicode/async input; JS/.NET Stop and recovery; timeout;
output bounds; compiler/download errors; blocked storage; and mobile layout.
Actual desktop dark/light and mobile screenshots were inspected separately.
These checks do not imply owner aesthetic acceptance or universal browser support.

## Future deployments

Push reviewed, authorized changes to `main`. The pinned-action workflow in
`.github/workflows/pages.yml` builds and verifies the candidate before its
deployment-only job receives Pages/OIDC write permissions. A failed gate does
not deploy. Keep private continuity, credentials and receipts outside `public`.

Use the development guide's browser command with
`LIVE_URL=https://zanark.github.io/CompilerOTG/` for live checks, and verify
the exact workflow SHA/deployment identity, not only a green badge.
GitHub Pages supplies the asset CORS needed by the opaque-origin runner;
live browser execution verified that integration.

There is no execution server, analytics, scheduled tracking job or secret
provisioning. Java execution and Scratch-like blocks remain future work.

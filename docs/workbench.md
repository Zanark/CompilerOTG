# Workspace tools

The expansion was first qualified as a local review build. The owner subsequently
authorized pushing it on 2026-11-29. Local qualification remains recorded in
[workstream 43](../TODO/43_LOCAL_WORKBENCH_PREVIEW.todo); hosted verification and
actual Pages delivery are separate [deployment records](deployment.md).

Open the four-square **Workspace tools** button in the editor's file toolbar.
The workspace itself stays focused on code: no new navbar row or bottom footer.

## 1. Workspace command palette

Search **Guided tutorial** for the replayable highlighted walkthrough of the
workspace and all thirty tools. **Help → Start guided tutorial** opens the
same experience; [navigation and safety](tutorial.md).

Press **Ctrl/Cmd + Shift + P**, or choose **Find a command** in Workspace tools.
Search workspace actions, open tabs and every theme. Multiple words narrow the
results; Up/Down selects, Enter applies, Escape closes. Results can also be clicked.
Unavailable actions are omitted and availability is checked again on execution.
Monaco's separate **F1** editor-command menu remains available.

Commands reuse the existing controls and tab identities. A display filename is
not substituted for a model URI. Opening the palette closes the other tools/help
dialog rather than leaving a stack of inert windows.

![Actual workspace command palette](assets/workbench-commands.webp)

*Search commands with the keyboard; the selected result is highlighted without
moving focus out of the search field.*

## 2. Source-file import and drop

Choose **Source files / Choose source files**, or drop files onto the code pane.
Supported UTF-8 extensions are `.js`, `.ts`, `.py`, `.c`, `.cpp`, `.cs`, `.java`,
`.php`, `.lua` and `.sql`. An empty source file is valid. Invalid UTF-8, binary
NULs, unsafe names, unsupported extensions and oversized batches reject explicitly.

Up to **16 files** open at once, each at most **128,000 characters**, within the
existing **2 MB project** limit. Files become new named tabs, selecting the last
file. Other language buffers start with their usual examples. Existing tabs,
input, breakpoints and models are not replaced. Downloads retain the source text
and use the tab name with the canonical language extension.

The batch is all-or-nothing. Read/validate every file and validate the prospective
workspace size before attaching any tab. A delayed read may merge with current
edits in the same project, but cannot attach itself to a different project that
replaced it while reading. Debugging and formatting lock document-changing actions.
These tabs remain **independent console programs**, not a linked filesystem or
multi-file module project. Java remains editor-only.

**Import project JSON** remains the separate, confirmed replacement operation.
Files are decoded by this browser; this feature has no upload endpoint.

## 3. Explicit local project checkpoints

In **Checkpoints**, enter a name and choose **Save checkpoint** before an
experiment. This copies the entire project: open/closed state, names, all language
buffers, input, breakpoints, selection and project theme. Preview the active
source for any saved tab before deciding to restore.

There are at most **six checkpoints and 2 MB total**. Nothing silently rotates
out: delete an unwanted checkpoint before saving another when full. Restore
requires confirmation, stops any run and replaces the whole project. Cancel
leaves it alone. Restored objects are cloned through the workspace parser, not
shared with the stored snapshot; subsequent edits cannot rewrite that checkpoint.
An intentionally empty workspace can also be checkpointed.

![Saved project with source preview](assets/workbench-checkpoints.webp)

*An explicit checkpoint retains the whole project; the selected saved tab can
be inspected before confirming a whole-project restore.*

History is explicit browser-local storage, **not encrypted or a cloud backup**.
Closing a tab does not remove its copies in previously saved checkpoints.
**Delete selected** and **Clear history** require confirmation and do not edit
the current project. Export important work as portable JSON before destructive
changes or clearing browser data. Checkpoint history is separate from project
exports, wallpaper files and editor-view preferences.

Malformed saved history stays protected instead of being overwritten by an empty
fallback. Explicitly clearing history permits a clean retry. Quota/blocked-storage
failures report visibly; no checkpoint is shown as saved unless its write succeeds.

## 4. Original code recipes

**Recipes** contains ten small original examples: one per editor language,
including nine runnable programs and one clearly editor-only Java example.
Search by topic/language or use the language filter. Opening a recipe creates
a new tab without touching existing programs. **Nothing runs automatically.**
Use normal Run; debugger boundaries are unchanged.

Examples include JavaScript array pipelines, TypeScript typed records, Python
word counts, C binary search, C++ prefix sums, C# dictionaries, PHP JSON,
Lua table mapping and SQLite grouping. C's binary search halves a sorted search
range; prefix sums trade linear preprocessing/storage for constant-time range
queries. These are learning examples, not claims that the IDE itself uses those
algorithms. Their exact source is in `src/recipes.ts`.

## 5. Persistent view settings

**Editor settings** offers **11-24px font size**, wrapping, minimap visibility,
selection-only/all whitespace and absolute/relative/hidden line numbers.
It also includes independent **Console wrapping** and **Debugger wrapping**.
The same bent-arrow toggle is directly available in each pane's toolbar;
highlighted means on. Changes apply immediately and persist across tabs and reloads.
**Reset view settings** returns to 14px, editor wrapping/minimap off,
console/debugger wrapping on, selection-only whitespace and absolute line numbers.

Unwrapped console lines scroll horizontally. Unwrapped debugger names/values
remain reachable in their columns; wrapping does not resume or step execution.
Neither mode truncates or changes the underlying source, output or variable text.

These are reading preferences, not source transformations or formatter settings.
They remain usable during paused debugging. They are separate from project JSON;
import/restore does not replace them. Bad saved settings remain protected until
explicit reset. Failed writes leave the current view usable but are reported,
not described as persistent success.

![Persistent editor-view preferences](assets/workbench-editor-settings.webp)

*Change the editor's reading layout without rewriting the program. These
preferences are separate from project backups and checkpoints.*

## 6. Practice tools

**Practice** adds a paginated launcher for multi-case verification, actual runtime
benchmarking, seeded input generation, native sample
literals, personal snippets, algorithm traces, the pattern decision guide,
contract comparison, DSA quick access and isolated regex matching. The same
tools are searchable in the command palette. [Usage and limits](practice.md).

## Existing theme photographs

The existing **Academia** pair now uses the owner's selected open-book/coffee
photographs: Pexels accounts **sheep / 1846422** and **ioanamtc / 4346325**.
Dark uses charcoal/iron-green surfaces with warm brass and parchment;
light uses latte/cream surfaces, espresso text and muted blossom accents.
Immutable `dark-academia-reading.webp` / `light-academia-coffee.webp` URLs
preserve the old photo assets for pinned builds. The manifest records both
selected-source hashes and truthful filename-based attribution.

The fifth family pairs **Aurora**, dark teal glass with emerald accents and
mint/cyan syntax, and **Glacier**, pale ice-cyan glass with slate/teal reading roles. The
sun/moon control pairs them; editor, whole-site colors and background move together.
The owner's selected Pexels photographs replace the initial vector backgrounds:
Aurora uses Tobias Bjorkli's photo **1663376**; Glacier uses Kristoffer Brink
Jonsson's photo **1647220**. Both are self-hosted 3840x2160 WebP crops, not
hotlinks. Wallpaper settings show their photographer/source links; the
[credits manifest](../public/wallpapers/credits.json) records source and encoded
hashes. The superseded original SVGs remain available for earlier builds.

Glacier's native **84% chrome / 82% editor tint** and backdrop-only lift deliberately
favor a controlled reading surface. Existing theme defaults are unchanged.
Global glass transparency and independent text brightness still apply. Arbitrary
custom images or high gain/transparency are not universally contrast-certified;
reduced-transparency/unsupported-blur fallbacks remain opaque.

Pre-expansion builds do not know these new theme IDs. Select **Default (theme)**
before exporting a project for one of those older builds. New preferences/checkpoints themselves do not migrate or
rewrite the existing v1 project schema.

## Implementation boundaries

```mermaid
flowchart TD
    A[Workspace tools and command palette] --> B[Typed local validators]
    B --> C[Atomic named source-tab batch]
    B --> D[Explicit project snapshots]
    B --> E[Editor-only view preferences]
    C --> F[Existing workspace and lazy tab models]
    D --> F
    F --> G[Existing browser-local execution]
    E --> H[Monaco updateOptions]
```

`src/workbench.ts` owns the dialogs, keyboard interactions, file decoding,
guarded storage and previews. `src/workbench-state.ts` owns pure validation,
limits and schemas. `src/main.ts` provides bounded tab addition, shared project
replacement and existing action callbacks. Commands scan a small local list;
snapshots are bounded and explicitly requested. There is no backend, account,
new runtime provider or external library dependency.

Unit checks cover malformed/bounded preferences, source names and checkpoint
schemas/byte budgets. `tests/browser/workbench.spec.ts` exercises actual UI,
storage, cancellation, delayed reads, download bytes, debugging locks, mobile and
every recipe runtime. Theme tests separately cover pairing, persistence, original
image identity and sampled default/opaque reading contrast.

The complete isolated browser suite passed **136/136**. Actual visual review
then caught native-gray primary actions; a scoped style correction reuses the
existing themed Run colors. All **38 affected browser cases** pass afterward,
including explicit primary-button color checks in Aurora and Glacier. The
39 unit/24 foundation checks, strict build and 370 exact runtime hashes pass.
Fresh desktop/tools/mobile captures were reviewed, and the complete 602-file
snapshot was also exercised through the versioned preview server before
promotion. The root and five entry/artwork assets served at
**http://127.0.0.1:4177/** independently match that snapshot. No owner browser was
reloaded. Those were initial local results; subsequent authorized hosted/public
qualification is recorded in [deployment records](deployment.md), not inferred
from the local run or treated as aesthetic approval.

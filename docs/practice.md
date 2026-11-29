# Practice tools

Open **Workspace tools / Practice**, or find a tool with **Ctrl/Cmd + Shift + P**.
The existing navbar, themes and square frosted-glass surfaces are unchanged.
The launcher is paginated; each tool has Configure/Results tabs, closable **?**
help and a close button. Results use pages; **Copy complete result** copies every
page, not only the visible text. Nothing runs or replaces source on opening a tool.

## Reproducible inputs

The **Seeded input generator** creates arrays, sorted arrays, duplicate-heavy
arrays, matrices, lowercase ASCII strings and simple undirected graphs. A seed
and identical settings reproduce identical output locally. Size headers are
included; adapt them to the judge's format. Graphs need not be connected.
Bounds: 200 array/string values, 20x20 matrices, 50 vertices / 200 graph edges;
integer values between -1,000,000 and 1,000,000.

Copy the result, or explicitly **Use as stdin**. Replacing nonempty input requires
confirmation. Your program is never replaced.

## Native sample literals

Convert validated JSON into a native expression for the current editor language.
This does not evaluate JSON, format the program or insert source automatically.
Input is limited to 16,000 characters, 2,000 values and depth 12.

JS/TS/Python/PHP support nested arrays/maps and their native booleans/null.
Lua tables cannot preserve JSON null and reject it. C/C++ support signed 32-bit
integers, ASCII strings and nonempty flat integer arrays; C++ arrays require
`<vector>`. C#/Java support scalars and arrays, not JSON object maps. SQLite
supports scalars only. Unsupported control characters/shapes are explicit errors.
Numeric precision is JavaScript safe-integer precision, not arbitrary precision.
Java expressions remain editor-only: conversion does not enable its execution.

## Personal snippet shelf

Give a fragment a name and explicitly **Save selection / current source**.
Only the selected text is saved when a selection exists; otherwise save the
current document. Search saved names/languages, preview/copy the complete fragment,
or insert it at the cursor. Insertion never replaces selected text and is a single
Undo step. The current language must match, and execution/editor locks still apply.

There are at most 20 fragments, 16,000 characters each, 60-character names and a
160,000-character serialized shelf. Delete/reset requires confirmation and leaves
the current program alone. No automatic source collection or upload is performed.
Storage belongs to this browser/profile, is not encrypted and is not cloud-backed.
Malformed data is preserved until explicit reset; failed writes are reported and
never shown as saved.

## Algorithm traces

Step first/previous/next/last through bounded binary lower-bound search, prefix
sums or BFS. Binary search requires ascending integers; duplicates resolve to
the first matching/insertion position. Prefix sums include the leading zero.
BFS takes adjacency lists and a source vertex; unreachable distances remain -1.
These are actual illustrative model operations, **not a debugger for your code**.

## Pattern decision guide and contract comparison

The guide asks about the goal and its assumptions, explains a recommendation
from the shipped catalogue and opens that block. For example, unit-cost shortest
paths recommend BFS; negative weights explicitly do not recommend Dijkstra.
It is not a universal problem solver or correctness proof.

Comparison independently contrasts two blocks' contract, complexity, pitfalls,
usage cue or active-language availability, one dimension at a time. Open either
block directly. Complexity is canonical metadata, not measured performance.

## DSA quick access

Choose **Pin** above a selected block's Helper/Example/Learn view. Practice's
quick-access tool shows favorites and the 12 most recently opened blocks.
Opening a collection entry uses the current editor language and existing library
availability rules. Pins/recents count as one feature and store stable IDs only,
not source code. Reset clears this collection, not snippets or programs.

## Regex playground

Test **JavaScript-flavor** regular expressions regardless of the editor language.
Use `g` for all matches. Results include capture groups and UTF-16 start/end
offsets; unmatched groups appear as null. Zero-width matches advance safely,
including Unicode mode. Pattern/input limits are 256 / 8,192 characters.
At most 100 matches and bounded group/text previews are returned.

Execution uses a disposable worker, never the main UI thread. Cancel, close or
the two-second timeout terminates it. Invalid syntax, load failures and result
truncation are explicit; no program/input is modified.

## Implementation

```mermaid
flowchart TD
    A[Practice launcher or command] --> B[Compact configure/results dialog]
    B --> C[Bounded models and canonical DSA contracts]
    B --> D[Explicit guarded browser-local stores]
    B --> E[Disposable regex worker]
    C --> F[Paginated preview and complete-result copy]
    D --> F
    E --> F
    F --> G[Explicit input application or undoable fragment insertion]
```

`src/practice-tools.ts` owns the UI, `practice-models.ts` the deterministic
models, `practice-state.ts` the snippet/collection schemas and `local-store.ts`
the shared malformed/quota protection also used by existing workbench storage.
`regex-worker.ts` owns bounded matching. No dependency, language or theme was
added. Local model, browser and publication evidence belong to the numbered
workstreams and release records, not an inference from this implementation.

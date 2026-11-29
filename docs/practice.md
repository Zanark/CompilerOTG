# Practice tools

Open **Workspace tools / Practice**, or find a tool with **Ctrl/Cmd + Shift + P**.
The existing navbar, themes and square frosted-glass surfaces are unchanged.
The launcher is paginated; each tool has Configure/Results tabs, closable **?**
help and a close button. Results use pages; **Copy complete result** copies every
page, not only the visible text. Nothing runs or replaces source on opening a tool.

## Multi-case verification

Run a single snapshot of the current source/language against **1..8 cases**:

```json
[
  {"name": "Small input", "stdin": "21\n", "expected": "42\n"},
  {"name": "Larger input", "stdin": "42\n", "expected": "84\n"}
]
```

Each case starts a fresh instance of the existing browser-local provider.
The program must read the specified stdin; SQLite requires **empty stdin** and
executes editor SQL against a fresh in-memory database, not an invented stdin
API. Results include actual stdout, stderr, exit status,
errors, expected output and pass/fail. A nonzero exit always fails. A runtime
provider/transport/startup error stops the remaining batch rather than repeatedly
retrying compiler startup. A nonzero program exit is recorded per case; later
cases still run, since their different inputs might succeed.

**Exact** compares stdout character-for-character as a JavaScript string. Optional
**Normalize line endings / trailing whitespace** changes CRLF/CR to LF and trims
only the end of the entire output. It does not erase leading or interior spaces.
Case JSON is at most 128,000 characters; stdin/expected strings at most 64,000
each, names at most 60. An empty input or expected output is valid.

![Actual two-case verification result](assets/practice-cases.webp)

*Two real browser-local executions pass. Results preserve each case's actual
output and exit status; copying includes pages not currently visible.*

## Runtime benchmark

Choose **1..5 measured runs**, optionally preceded by **one excluded warmup**.
The current source and stdin are snapshotted once. Each run uses a fresh runtime;
browser downloads/caches, machine load and provider initialization still affect it.
The result includes individual actual outputs/timings and min/median/max for:

- **Startup:** observed time before the provider's first Running event.
- **Active:** observed time after Running until completion; compilation may occur
  here, depending on the provider. This is not pure CPU or algorithm time.
- **Total:** observed wall time from starting the isolated execution to completion.

Failed/nonzero/incomplete runs, including warmup, abort the benchmark and show the
failure instead of statistics. This measures the selected browser/runtime lane;
it does not establish asymptotic complexity or compare different providers fairly.

All execution tools take exclusive execution ownership. Editor/input, document-changing
actions, normal Run and debug are locked until completion. **Cancel**, dialog
close and page exit dispose the owned runtime. The central Stop handler also
routes to that owner rather than a previous normal run. Source/input remain
unchanged, earlier Console output is retained, and normal execution is restored.
Every existing executable provider is used as-is; Java stays editor-only.
Each run retains the existing four-minute startup / 15-second active limit.

## Differential execution

Compare the editor program against a pasted **same-language reference**.
Switch Input view between Reference program and Input cases. Supply 1..4 JSON
objects with `stdin` strings and optional names; no expected output is invented.
Candidate and reference each get a fresh real provider, sequentially, under the
same execution lock as verification/benchmark. SQLite cases require empty stdin.
The reference is transient and never replaces or saves into the editor.

Only zero-exit programs with matching stdout agree. Stderr and individual
outputs/timings are retained. Exact/normalized comparison has the same semantics
as verification. Nonzero exits never count as a match, even if both programs
fail identically. Provider failure stops the batch; a null reference means it
was not run after candidate provider failure. Agreement is not correctness:
both implementations can contain the same mistake. Java remains editor-only.
Cancel/close/Stop release the same exclusive owner and dispose its runtime.

![Actual runtime benchmark result](assets/practice-benchmark.webp)

*Two measured JavaScript executions, with real individual samples and
startup/active/total min/median/max. These wall timings are not CPU benchmarks.*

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

![Explicit language-tagged personal fragment](assets/practice-snippets.webp)

*A deliberately saved JavaScript fragment, not automatic collection of edits.
Preview, copy and one-step-Undo insertion do not replace the current program.*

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

## Output difference inspector

Compare two pasted outputs without executing code. Input view switches left/right
without stacking two large editors. Exact comparison preserves whitespace; the
optional normalization matches verification. Results show aligned
same/added/removed lines and the first zero-based UTF-16 mismatch.
Each side accepts 16,000 input units and 200 decoded lines.

HTML textareas normalize CR/CRLF to LF. For an exact escaped distinction choose
**JSON string**, for example `"42\r\n"` versus `"42\n"`. Digest/table text inputs
likewise operate on captured textarea text, not original clipboard bytes.

## Exact integer and combinatorics labs

The bit lab uses BigInt and modular 8/16/32/64-bit arithmetic, not JavaScript
32-bit operators. A/B accept signed decimal, hex or binary, at most 80 characters.
Inspect signed/two's-complement and unsigned values, masks, popcount, bitwise
operations, wrapped arithmetic and logical/arithmetic shifts, including by width.

Combinations, permutations and factorials support n up to 2,000; Catalan up to
1,000. k must be 0..n. Optional positive modulus is applied to the exact integer,
including composite moduli; no unjustified modular inverse is used.

## Unicode inspection and text digests

Inspect up to 2,048 UTF-16 units as code points, offsets, actual UTF-8 bytes and
browser-version grapheme clusters. Deliberately copy NFC/NFD/NFKC/NFKD output;
normalization never edits source. Lone surrogates are flagged and TextEncoder's
replacement behavior is explicit.

Text digest uses actual WebCrypto SHA-256/384/512 over captured UTF-8 text,
including whitespace, up to 64,000 UTF-16 units. Lone surrogates are rejected
instead of silently replaced. Optional expected hex is case-insensitive.
Nothing is uploaded/saved. This is neither encryption nor password hashing.
Requires localhost/HTTPS and WebCrypto. Cancel/close discards stale completions;
the browser's digest operation itself has no abort API.

## Supplied graph workbench

Provide 1..100 vertices and up to 200 `[from,to]` or `[from,to,weight]` edges.
Weights are safe integers. Adjacency JSON and n/m-prefixed edge-list output retain
parallel edges and self-loops. Analysis includes degrees, weak/undirected
components, isolation and cycles; directed acyclic input receives a topological
order. Undirected loops contribute degree two. This analyzes supplied topology,
not random generation, a BFS animation or a shortest-path solver.

## JSON Pointer and delimited tables

RFC 6901 string pointers select own JSON values: empty selects root, `/` selects
an empty key, `~1` escapes slash and `~0` tilde. This is not JSONPath or JavaScript
evaluation. Canonical existing array indices only; inherited properties fail.
Inspect immediate child pointers (at most 200). Existing sample JSON bounds
apply: 16,000 characters, 2,000 values, depth 12 and safe integer precision.
Pointers are at most 1,024 characters. Output is reserialized JSON.

CSV/TSV conversion handles quoted delimiters/newlines, doubled quotes and empty
cells. Rows remain strings, including leading zeroes. Object mode requires
nonempty unique headers and identical own keys for reverse conversion.
Bounds: 32,000 text characters, 200 rows including header, 64 columns, 2,000 cells;
JSON input additionally follows sample bounds. Export uses CRLF records.
Spreadsheet formulas are preserved, not executed or neutralized; do not paste
untrusted formulas into a spreadsheet. No files are read or written.

## Complexity budget planning

Compare explicit coefficient-one n, n-log, n-squared, n-cubed, exponential and
factorial models against an operation budget up to 10^30. n and the largest-input
search ceiling are 10^9. Capped exact arithmetic labels above-budget bounds
instead of constructing gigantic integers. n-log means n*max(1,ceil(log2(n))).
Zero largest-fitting input means no positive input fits. Array payload uses
explicit bytes/element and excludes runtime/container overhead.
This does not infer a program's Big-O, CPU speed or peak memory.

## Implementation

```mermaid
flowchart TD
    A[Practice launcher or command] --> B[Compact configure/results dialog]
    B --> C[Bounded models and canonical DSA contracts]
    B --> D[Explicit guarded browser-local stores]
    B --> E[Disposable regex worker]
    B --> H[Exclusive execution lease and source/input snapshot]
    H --> I[Sequential fresh existing runtime instances]
    I --> J[Real stdout comparison or observed timing summary]
    C --> F[Paginated preview and complete-result copy]
    D --> F
    E --> F
    J --> F
    F --> G[Eligible results: explicit input application or undoable insertion]
```

`src/practice-tools.ts` owns the UI, `practice-models.ts` the deterministic
models, `practice-state.ts` the snippet/collection schemas and `local-store.ts`
the shared malformed/quota protection also used by existing workbench storage.
`practice-execution.ts` validates cases, compares output and summarizes actual
execution events; `main.ts` owns the exclusive lease and editor controls.
`regex-worker.ts` owns bounded matching. No dependency, language or theme was
added. Local model, browser and publication evidence belong to the numbered
workstreams and release records, not an inference from this implementation.

`math-tools.ts` owns bounded exact arithmetic/budget models, `text-tools.ts`
owns output/Unicode/Pointer/digest inspection and `data-tools.ts` owns supplied
graphs and delimited tables. WebCrypto completions carry an operation identity
so cancel/close cannot let stale work overwrite a newer tool result.

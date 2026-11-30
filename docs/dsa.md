# DSA workbench: recognize, connect, solve

The goal is **choosing the right building block before memorizing its syntax**.
Open **DSA library** in the top bar, or find it in the command palette.
This is an offline, original-source library, not an AI answer generator, remote
plugin installer, problem scraper or guarantee of a correct LeetCode submission.

## A practical workflow

1. Identify what the problem needs: membership, counts, a frontier, range totals,
   an ordering, connectivity or a recurrence.
2. Search that cue rather than remembering the algorithm name. Open **Filters**
   to choose a roadmap stage/topic or show unavailable language references.
   The library automatically follows the **active tab's language**, including
   when switching between same-project files.
3. Use **?** for an everyday explanation, or **Learn** for simple explanations,
   input/output, complexity, pitfalls, placement and references. All 24 blocks
   explain their purpose in plain language. An algorithm is only a valid black
   box when your input satisfies its assumptions.
4. Change the values/calls in the editable runnable example and choose **Open
   example in new tab**. Nothing runs automatically or replaces an existing tab.
   Use ordinary **Run code**. The baseline output is for the original example,
   not a prediction for your edits.
5. To compose into your solution, position the Monaco cursor at the appropriate
   declaration scope, then **Insert helper at cursor**. Selection text is not
   replaced. The insertion is one undoable edit, and duplicate marked helpers
   are rejected. Alternatively copy the helper and place it manually.

Examples intentionally include console entry points. LeetCode usually supplies
its own class/method signature and node types: copy the helper and adapt the call,
not the entire console program. Export important work.

### C# hash map quick start

Search **hash map**. The helper uses
`System.Collections.Generic.Dictionary<int, int>` and `TryGetValue` to count
values. Its example also identifies creation, lookup, assignment, membership,
removal and key/value iteration. Fully qualified type names let the helper
class live outside `Main` without inventing or rewriting `using` directives.
The map is not sorted; use another structure when order is the requirement.

The selected-block header uses a centered **pin icon**, not a clipped text
label. Its filled/accented state means pinned; hover/focus reveals Pin/Unpin,
and assistive technology receives the current action and pressed state.

### Language-specific behavior

Choose **Learn / Language behavior** for additional native API concepts,
standalone examples, expected observations, cautions and source references.
For example, C# `HashSet.Add` returns false for a duplicate; JS `Set.add`
returns the Set itself and Python `set.add` returns None. The notes follow
the active language across all 24 blocks, including explicit no-helper and
Java editor-only boundaries. Arrows reveal the complete text; the copy icon
copies the complete standalone program without running or inserting it.
[Detailed findings, coverage and primary references](dsa-language-concepts.md).

The floating square-glass launcher aligns with the editor's right navbar edge.
The dock uses **Browse / Helper / Example / Learn** tabs and matches the
editor/output column height. Search stays visible in Browse; the dismissible
Filters popover holds secondary controls. `Filters *` marks an active filter;
its tooltip names the selected stage/topic. Lists, explanations and source use
pages rather than a long nested scrollbar. Source pagination preserves the
complete draft: Copy, Insert and Open example operate on every page together.
Editing one example page preserves the rest of the program.

At narrower widths, **Library / Editor / Console** tabs show one workspace
view at a time; Console has **Output / Input / Debugger** tabs. This avoids
stacking three windows beyond the viewport. The editor and potentially large
program output retain their own normal content scrolling; finite screens and
arbitrary zoom/output cannot guarantee zero scrolling everywhere.

Escape first dismisses an open help/filter popover; otherwise it closes the
dock and restores launcher focus. Notifications have named close buttons.
Draft edits are remembered separately for each pattern and language **in this
page only**; open a code tab or copy them before reloading.

![C# dense shortest-path contract and native code](assets/dsa-graph.webp)

*Actual Aurora browser capture: the dense Dijkstra helper and its simple
explanation. Learn retains the non-negative-weight restriction and full contract.
The independent editor is unchanged; this image is not an execution receipt.*

<details>
<summary>Narrow-screen layout</summary>

<img src="assets/dsa-mobile.webp" width="360" alt="Sakura DSA library with workspace tabs and paged search results on mobile" />

*Actual 360px browser capture: Library / Editor / Console navigation keeps one
workspace view visible. Browse results use pages; help and code remain in tabs
instead of extending the document horizontally or vertically.*

</details>

## Roadmap navigation

The owner-selected study sequence preserves the **original HashMap start**:
Fundamentals, Seen Before, Frequency, then Complement Lookup / Grouping.
It then appends the foundation bridge and dependency-aware phases below.
Section numbers are topic identities, **not** a numerically sorted sequence.

| Stage | Section order |
|---|---|
| Foundation bridge | 2, 42, 3, 4 |
| 1. HashMap transfer | 5 |
| 2. Linear patterns | 9, 10, 11, 12, 14 |
| 3. Pointers and state | 6, 7, 8 |
| 4. Monotonic search | 13 |
| 5. Recursive reasoning | 15, 16, 38 |
| 6. Hierarchy and priority | 17, 18, 19, 20 |
| 7. Graph core | 21, 22, 23, 24, 25 |
| 8. Optimization | 26, 27, 28, 29, 30 |
| 9. Advanced tools | 31, 32, 33, 34, 35, 36 |
| 10. Specialization | 37, 39, 40, 41 |
| 11. Transfer | 43, 50 |

Divide & Conquer (38) is deliberately integrated into Phase 5, not silently
dropped because it is absent from the source phase appendix. Study-support
sections 1 and 44-49 are cross-cutting references, not prerequisite plugin gates.
Topics without a shipped helper say **reference**; choosing one does not
manufacture code, completion or mastery. This is a navigation map, not progress
tracking or evidence of the user's understanding.

## Shipped implementation boundary

The first release supplies **24 building blocks**:

| Family | Ready patterns |
|---|---|
| Containers | Frequency map, hash set, bracket stack, FIFO queue, min-heap extraction |
| Search and arrays | Lower bound, prefix sums, fixed sliding window, sorted two pointers, hash-map two sum, monotonic next-greater stack |
| Dynamic programming | Kadane, strict LIS length, 0/1 subset sum |
| Graphs | BFS distances, iterative DFS reachability, Kahn ordering, DSU, dense Dijkstra |
| Number theory | Euclidean GCD, modular binary power, sieve |
| Strings and range structures | KMP prefix function, Fenwick tree |

| Active language | Supplied variants |
|---|---|
| C#, JavaScript, TypeScript, Python | All 24 |
| C++, Java | Frequency, set, stack, queue, heap, lower bound, prefix sums, GCD |
| PHP, Lua | Frequency, stack, queue, lower bound, prefix sums, GCD |
| C | Lower bound, prefix sums, GCD; explicit lengths/caller-owned output |
| SQLite | Relational frequency, ordered prefix totals, fixed two-row window |

That is **130 language variants**, of which **122 are executable here** and
eight are Java editor-only templates. No unavailable language combination
silently inserts another language. Uncheck **Ready in this language** to read
other contracts; unavailable combinations have no insertion/example action.
The separate wider reading map is **not** an implementation claim.

SQLite examples are relational equivalents, not procedural containers. Query
cost depends on the plan/indexes. Prefix rows do not include the procedural
leading-zero sentinel, and its fixed-window example uses `k = 2`.
Lua tables are one-based; the lower-bound answer is deliberately a zero-based
offset, and prefix offset `i` is stored at `prefix[i+1]`.
C prefix output needs `n+1` writable elements, with no input/output aliasing.
C/C++ GCD uses unsigned input for the non-negative contract. The bundled
Clang runtime disables C++ exceptions: even a never-taken `throw` fails to
compile. Its helper therefore uses the non-negative unsigned API rather than
silently changing the compiler lane or adding exception-runtime downloads.

Normal Run is the execution path. Java remains editor-only. JS/TS, C# and
educational C/C++ debugger subsets do not qualify every container/API here.
Finite runtime limits and browser memory still apply; large inputs are not
automatically safe simply because a small example runs.

## Research: what can actually be plugged in?

Reviewed on **2026-11-29**. “All DSAs” is not a finite, universally agreed list:
new algorithms and domain-specific variants continue to exist. The survey uses
the broad [CP-Algorithms navigation](https://cp-algorithms.com/navigation.html)
as a taxonomy, checked against language/runtime documentation. The implementable
unit is a **specific API with a specific invariant**, not a topic name.
All bundled code and explanatory text are original; linked sources supply
concepts/contracts, not copied solution collections.

### Three different forms of reuse

| Kind | Good reuse boundary | What you still decide |
|---|---|---|
| Native container | Dictionary, set, deque, priority queue and their actual operations | Key equality, ordering, lifetime, mutation and memory |
| Reusable algorithm | Lower bound, BFS, DSU, prefix function, Fenwick update/query | Valid inputs, units, indexing, infinity/sentinel and numeric width |
| Problem-solving pattern | Sliding window, greedy, backtracking, dynamic programming | State definition, feasibility, recurrence/proof and answer reconstruction |

A greedy proof or a DP state cannot be selected automatically from a problem
title. This release offers recognition cues and concrete templates, not that
false promise. Start with standard containers when their invariants fit, rather
than hiding them behind a giant custom framework.

### Survey and selection map

The following extends well beyond the shipped library. **Reference-only topics
are not downloadable plugins.** Costs refer to standard algorithms with their
usual assumptions, not every possible implementation.

| Problem signal | Candidate black boxes | Important boundary |
|---|---|---|
| Repeated keys, grouping, membership | Hash map, set, multiset/frequency map | Average access vs worst case; collision/equality semantics; ordering is separate |
| Ordered lookup, predecessor/successor | Balanced BST, ordered map/set, treap, skip list | O(log n) operations; not the same contract as a hash table |
| Recent unmatched item | Stack, min-stack | LIFO; augment min history consistently with pops |
| Arrival order / both ends | Queue, deque, ring buffer | FIFO; avoid O(n) front removals; bounded buffers need explicit overflow policy |
| Repeated best item / top k | Binary heap, priority queue, indexed heap | Peek O(1), updates/extract O(log n); ordinary heaps lack arbitrary decrease-key |
| Sorted boundary / monotone feasibility | Binary search, lower/upper bound, search on answer | Predicate monotonicity and half-open bounds need a proof |
| Pair/triplet on sorted data | Two pointers, sort + scan | Sorting changes source indices; 3-sum adds an outer loop/deduplication |
| Consecutive subarray constraints | Fixed/variable window, prefix + map, monotonic deque | Negative values invalidate many variable-sum shrinking strategies |
| Unchanged range aggregate | Prefix sums, sparse table | Prefix subtraction needs invertibility; classic O(1) overlapping sparse queries require idempotence |
| Mutable range aggregate | Fenwick, segment tree, lazy segment tree | Operation algebra, range endpoints and update propagation differ |
| Rank/selection | Sort, quickselect, order-statistic tree, coordinate compression | Quickselect's expected linear time is not a universal worst-case promise |
| Nested or next-greater structure | Monotonic stack/deque | Strict/non-strict comparison controls equal values |
| Pointer-chain transformations | Linked-list reverse, merge, Floyd cycle detection | Ownership, null handling and judge-provided node definitions |
| Tree traversal / ancestors | Pre/in/postorder, BFS, binary lifting, Euler tour + RMQ | Tree vs graph; recursion depth; ancestor/root conventions |
| Prefix dictionaries | Trie, radix tree | Alphabet/storage model; memory scales with total key length |
| String matching | KMP, Z, Rabin-Karp, Aho-Corasick | Character units; rolling hashes can collide; multi-pattern vs single-pattern |
| Palindromes / suffix structure | Manacher, suffix array/tree/automaton | Specialized invariants; much greater integration/testing cost |
| Unweighted paths / reachability | BFS, DFS, multi-source BFS, flood fill | Mark when enqueuing; grid boundary and direction rules belong to the caller |
| Weighted shortest paths | 0-1 BFS, Dijkstra, Bellman-Ford, Floyd-Warshall | 0/1 weights, non-negative weights, negative cycles, all-pairs cost |
| Dependencies / cycles | Kahn, DFS colors, SCC | Directed vs undirected cycle tests are different |
| Undirected connectivity | DSU, connected components, bridges, articulation points | DSU handles additions; deletion/rollback requires a different API |
| Cheapest connectivity | Kruskal + DSU, Prim | Minimum spanning tree is not a shortest-path tree |
| Capacity/assignment | Max-flow/min-cut, bipartite matching, min-cost flow | Capacities, residual edges, integrality, reconstruction and cost limits |
| Exhaustive small choices | Backtracking, branch-and-bound, meet-in-the-middle | Exponential output cannot be hidden by a helper; prune only with valid rules |
| Overlapping subproblems | Memoization, 1D/2D/interval/tree/bitmask DP | State and transition are problem-specific; sentinel and iteration order matter |
| Local choices | Greedy, interval scheduling, exchange arguments | Requires proof; a heuristic that works on examples is not sufficient |
| Numeric constraints | GCD, sieve, fast power, modular inverse, CRT, combinations | Modular inverse needs coprimality; multiply-before-mod can overflow |
| Geometry / time-ordered events | Sweep line, convex hull, orientation, segment intersection | Precision, collinearity and duplicate points need explicit policies |
| Games / combinatorial structure | Nim xor, Sprague-Grundy, inclusion-exclusion | Only particular impartial-game/counting models satisfy the reduction |

### Design decisions supported by sources

- [Microsoft Dictionary](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2)
  supplies safe `TryGetValue` and generic key/value behavior.
  [PriorityQueue](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.priorityqueue-2)
  removes the lowest priority, not the greatest; the example avoids assuming
  a max-heap or importing an external package.
- [MDN Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)
  specifies average **sublinear** access, not mandatory O(1). The UI qualifies
  hash complexity instead of promising an engine implementation detail.
  JS numbers also have exact-integer limits; bitwise operators use 32-bit units.
- [Python collections](https://docs.python.org/3/library/collections.html) and
  [heapq](https://docs.python.org/3/library/heapq.html) support deque and min-heap
  choices. The current docs include newer APIs, but these examples use
  long-established APIs available in the bundled **Python 3.11**, not 3.14+
  max-heap additions.
- [C++ containers](https://en.cppreference.com/w/cpp/container.html) distinguish
  sequence, associative, unordered and adaptor families. Bundled templates
  avoid newer C++20/23/26 facilities unsupported by the existing Clang lane.
  [Java collections](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/package-summary.html)
  guide the editor-only counterparts; their presence does not enable Java Run.
- [PHP SplQueue](https://www.php.net/manual/en/class.splqueue.php) provides FIFO
  operations without front-shifting an array.
  [Lua tables](https://www.lua.org/manual/5.4/manual.html#3.4.7) require explicit
  index conventions rather than literal translation from zero-based languages.
- [SQLite windows](https://www.sqlite.org/windowfunctions.html) require explicit
  ordering and frame selection. `ROWS` and `RANGE` are not interchangeable when
  ordering keys repeat; the fixtures use unique positions and an explicit frame.
- [DSU](https://cp-algorithms.com/data_structures/disjoint_set_union.html)
  uses size plus path compression for the amortized bound.
  [Dijkstra](https://cp-algorithms.com/graph/dijkstra.html) requires non-negative
  weights; the delivered matrix implementation is honestly O(V squared), not
  mislabeled heap complexity.
- [Knapsack](https://cp-algorithms.com/dynamic_programming/knapsack.html)
  establishes the descending 0/1 transition; an ascending loop would silently
  allow unlimited reuse. [Fenwick](https://cp-algorithms.com/data_structures/fenwick.html)
  motivates the explicit zero-/one-based translation and guarded update index.

## Implementation and safety

```mermaid
flowchart TD
    A[Active tab and language] --> B[Search and readiness filter]
    B --> C[Specific contract and native variant]
    C --> D[Editable standalone example]
    C --> E[Reusable helper at cursor]
    D --> F[Validated new independent code tab]
    E --> G[Current model and lock check]
    G --> H[Prospective source and complete project limits]
    H --> I[One Monaco undo transaction]
    F --> J[Explicit normal Run]
```

`src/dsa-catalogue.ts` owns contracts and the wider reading map.
`src/dsa-variants.ts` owns original native implementations and complete examples.
`src/dsa-roadmap.ts` owns study order, explicit reference gaps and plain-language
explanations. `src/dsa-code-pages.ts` produces contiguous source offsets;
reassembly is exact, including blank lines, Unicode and tabbed drafts.
`src/dsa-workbench.ts` owns the tabbed non-modal browser, transient drafts,
pagination and guarded actions. Main owns mutation: validate the entire prospective
workspace before editing, never alias a checkpoint or replace another tab.
No new dependency, remote code fetch, storage migration or hosted execution
service is introduced.

Insertion is **text composition**, not an AST-aware refactoring engine. It does
not rewrite imports, deduplicate arbitrary user-defined names or adapt a judge's
signature. Helpers use `Cotg`/`cotg_` names to reduce accidental collisions.
The visible placement warning is part of the feature, not a claim that arbitrary
cursor locations compile. Example drafts are never evaluated in the UI thread.

The browser suite batches every supplied executable example through its actual
language runtime and checks each result separately. Unit tests additionally
execute the original JS examples, strict-type-check all TS examples, cover
edge contracts and compare selected algorithms with independent small-input
oracles. These checks do not prove every arbitrary input, integration or problem
solution correct. Actual release/local-preview receipts are recorded separately
in the workstream and [deployment guide](deployment.md).

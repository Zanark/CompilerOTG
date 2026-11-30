# Language behavior: the same pattern, different contracts

Open a block, choose **Learn / Language behavior**, and keep the desired
language selected in the top bar. The lesson changes with the active language.
Use the existing arrows to read the complete explanation, standalone example,
expected observation and caution. **Language reference** opens its source.
The copy icon copies the complete standalone program, not just its visible page.
Reading/copying never runs code, inserts a helper, creates a tab or changes stdin.

These are **additional concepts**, not replacements for the selected helper.
The helper's Input and output / Time and memory / Watch out lessons still apply.
Uncheck **Filters / Ready in this language** to explore combinations with no
native helper. Those combinations explicitly say so. Java remains **editor-only**:
its expected observations are reference expectations, not executed Java evidence.

## What is covered

Every one of the 24 blocks selects a relevant semantic family. There are nine
families across all ten editor languages: **90 language/family cards**, reused
where several algorithms depend on the same contract. This is not a claim of
240 independently different lessons or 90 new Practice tools. TypeScript shares
JavaScript runtime semantics, with typed examples and an explicit erasure note.

| Family | Selected blocks | Why this matters |
|---|---|---|
| Maps | Frequency map, hash-map two sum | Missing values, lookup side effects and updates |
| Sets | Hash set | Duplicate insertion, return values and equality |
| Stacks | Bracket stack, DFS, monotonic stack | Which end is removed, empty handling and return values |
| Queues | FIFO queue, BFS, topological order | Arrival order, head indices and removal costs |
| Heaps | Min-heap extraction | Min/max defaults, priorities and ties |
| Search | Lower bound, two pointers, LIS | Ordering, insertion positions and absent results |
| Arrays | Prefix sums, window, knapsack, DSU, sieve, Fenwick | Shared storage, indexing and empty aggregates |
| Numbers | Kadane, Dijkstra, GCD, modular power | Intermediate arithmetic, overflow and widening |
| Strings | KMP prefix function | Bytes, UTF-16 units, code points and offsets |

The KMP block builds a prefix-function table; it is not an implemented
full text-search or Unicode-normalization service. Its table positions use
the units of the underlying language string representation.

## Research findings and practical distinctions

Reviewed **2026-11-30** against the linked language-maintainer documentation,
API references and C++ working draft, and the actual shipped helpers in
[`dsa-variants.ts`](../src/dsa-variants.ts). All displayed explanations and
small examples are original, not copied reference examples.

### Duplicate insertion is not one portable boolean

| Language | Actual behavior in the card |
|---|---|
| C# | `HashSet<T>.Add` returns `true` for a new equal-comparer value, `false` for a duplicate |
| Java | `HashSet.add` similarly reports whether the set changed; editor-only here |
| C++ | Ordinary single-value `unordered_set::insert` returns a pair; `.second` reports insertion |
| JS / TS | `Set.add` returns the **Set object**, including on duplicates |
| Python | `set.add` returns **None**, including on successful insertion |
| PHP | The illustrated array-key set coerces `"7"` and integer `7` to the same key |
| Lua | A table-backed set needs a chosen membership-before-write convention |
| C | The bounded bitmap explicitly implements its own result; it is not a native HashSet |
| SQLite | `DISTINCT` is relational deduplication, not an `Add` operation |

The owner's C# example is therefore correct, but copying its boolean check to
JavaScript would make duplicates appear successful. Python needs membership
testing rather than `if seen.add(value)`. The UI shows the exact observable
return and resulting size for each example.

Important references:
[C# Add](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.hashset-1.add?view=net-8.0),
[Java Set](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/Set.html#add(E)),
[C++ unordered requirements](https://eel.is/c++draft/unord.req),
[JS Set.add](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/add),
[Python sets](https://docs.python.org/3.12/library/stdtypes.html#set-types-set-frozenset),
[PHP keys](https://www.php.net/manual/en/language.types.array.php),
[Lua values/tables](https://www.lua.org/manual/5.4/manual.html#2.1).

### Missing, null, false and zero are different states

- C# `TryGetValue` supplies the type default on a miss; its boolean distinguishes
  missing from a stored zero. The shipped frequency helper then increments it.
- C++ `unordered_map[key]` can create the missing zero-valued entry during
  lookup; `find` does not. Java `put` returns the previous value, not success.
- JS `Map.get` returns `undefined` on a miss; `??` preserves a stored zero.
  Python `get` does not insert, while `setdefault` may insert.
- PHP `isset` is false for a present null-valued key; `array_key_exists` is true.
  Lua `nil` means absence, whereas `false` can be a stored value.
- SQLite `COUNT(*)` includes NULL-valued rows; `COUNT(value)` skips NULL.
  `DISTINCT` merges repeated NULL results, while a UNIQUE column permits
  multiple NULL values under standard SQLite behavior.

[C# lookup](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.trygetvalue?view=net-8.0),
[C++ indexing](https://eel.is/c++draft/unord.map.elem),
[Python defaults](https://docs.python.org/3.12/library/stdtypes.html#dict.setdefault),
[PHP key existence](https://www.php.net/manual/en/function.array-key-exists.php),
[SQLite NULL handling](https://www.sqlite.org/nulls.html).

### Removal APIs and priority defaults must be read literally

C++ stack/queue `pop` returns void: read `top`/`front` first. Python `pop`
returns an item but raises on empty; C# TryPop/TryDequeue return success and
an out value. Java ArrayDeque poll returns null on empty; it rejects null items.
PHP array_pop's null can also be a stored value, so the size can matter.

Repeated JS shift/Python list.pop(0)/Lua table.remove(1) moves remaining items.
The shipped JS queue/BFS uses a head index; Python uses deque. Consumed
head-index slots are retained until cleared/compacted. Removing Lua slots can
create holes, making `#table` unsuitable for queue length.

Python heapq, C# PriorityQueue and Java PriorityQueue select the smallest
priority by default; C++ priority_queue and PHP SplPriorityQueue select the
largest. Equal priorities do not automatically imply FIFO. JS, Lua and C
have no standard PriorityQueue class; their cards explicitly distinguish
a full sort/minimum scan from a real maintained heap.

[C++ stack](https://eel.is/c++draft/stack.defn),
[C++ queue](https://eel.is/c++draft/queue.defn),
[Python deque](https://docs.python.org/3.12/library/collections.html#collections.deque),
[Python heapq](https://docs.python.org/3.12/library/heapq.html),
[C# priorities](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.priorityqueue-2?view=net-8.0),
[PHP priorities](https://www.php.net/manual/en/class.splpriorityqueue.php).

### Search and shared storage cause quiet algorithm bugs

Python bisect_left and C++ lower_bound supply insertion positions, not proof
that a value exists. C# and Java binarySearch APIs encode an absent insertion
point as a negative result and need not return the first duplicate. PHP search
can return integer zero, so compare strictly against false.

JS numeric sort needs a comparator and mutates its array. Lua tables start
at one, but the shipped lower-bound deliberately returns a zero-based offset.
C arrays carry no runtime bounds in their pointer; one-past-end cannot be read.

JS fill with one nested array and Python list repetition can share every row.
C#/Java array assignment and Lua table assignment share storage. C++ vector
copies integer elements; ordinary PHP array assignment has value semantics.
Those are different contracts, not translated synonyms for "copy."

[Python bisect](https://docs.python.org/3.12/library/bisect.html#bisect.bisect_left),
[C++ lower_bound](https://eel.is/c++draft/lower.bound),
[JS sorting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort),
[C array limits](https://www.gnu.org/software/c-intro-and-ref/manual/html_node/Limitations-of-C-Arrays.html),
[Lua length/borders](https://www.lua.org/manual/5.4/manual.html#3.4.7).

### Arithmetic and text units change the meaning of "same result"

The cards demonstrate JS Number precision loss, Python arbitrary-size integers,
defined C/C++ unsigned wrap versus undefined signed overflow, explicit C#
unchecked versus pre-operation widening, Java int wrap, PHP float promotion,
Lua configured integer wrap and SQLite scalar overflow to REAL.
**SQLite integer SUM instead reports overflow**; its empty result is NULL,
not zero. Widening only after an overflowing operation is too late.

For the same supplementary emoji: JS/TS/C#/Java count two UTF-16 units;
Python str and SQLite TEXT length count one code point; UTF-8 C/C++/PHP/Lua
byte lengths are four. Lua utf8.len provides a separate code-point count.
None of these is a general grapheme-cluster count. No optional PHP Unicode
extension is assumed.

[C/C++ unsigned arithmetic](https://www.gnu.org/software/c-intro-and-ref/manual/html_node/Unsigned-Overflow.html),
[C signed overflow](https://www.gnu.org/software/c-intro-and-ref/manual/html_node/Signed-Overflow.html),
[C# overflow context](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/checked-and-unchecked),
[Java addition](https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.18.2),
[SQLite expressions](https://www.sqlite.org/lang_expr.html),
[SQLite SUM](https://www.sqlite.org/lang_aggfunc.html#sumunc),
[SQLite length](https://www.sqlite.org/lang_corefunc.html#length).

## Implementation and evidence boundary

[`dsa-language-concepts.ts`](../src/dsa-language-concepts.ts) owns the family
mapping, original notes, source URLs and complete program wrappers.
[`dsa-workbench.ts`](../src/dsa-workbench.ts) reads the active selection,
uses that data in Learn, and pages the complete text with the existing
[`codePages`](../src/dsa-code-pages.ts) helper. Only explicit clipboard use
copies a program; this path never calls the runtime or helper insertion.

Model checks cover every block/language, exact page reassembly, JS/TS
observations and strict TypeScript semantic types. Browser checks cover
language switching, complete clipboard content, small-screen pages and
no source/input/tab mutation. A separate actual-provider probe groups all
nine family snippets per executable language. Java is excluded deliberately.
Test definitions are not passing evidence: workstream 85 records observed runs.

The current C++ draft contains newer syntax than this browser compiler.
Examples use the established APIs, not every feature shown by the latest
reference. C# examples likewise avoid new preview-only collection syntax.
GNU C documentation supplies language guidance, not a claim that the browser's
WASI compiler is GCC or that glibc is installed. No provider, language,
dependency, debugger support or native helper has been added by these lessons.

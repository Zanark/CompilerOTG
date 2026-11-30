import { languageFor, type LanguageId } from './languages.ts';

export const conceptFamilies = ['map', 'set', 'stack', 'queue', 'heap', 'search', 'array', 'numbers', 'string'] as const;
type Family = typeof conceptFamilies[number];
interface Concept {
  title: string;
  explanation: string;
  snippet: string;
  expected: string;
  caution: string;
  reference: string;
}
const note = (title: string, explanation: string, snippet: string, expected: string, caution: string, reference: string): Concept =>
  ({ title, explanation, snippet, expected, caution, reference });

export const blockConceptFamily: Record<string, Family> = {
  frequency: 'map', set: 'set', stack: 'stack', queue: 'queue', heap: 'heap',
  'lower-bound': 'search', prefix: 'array', window: 'array', 'two-pointers': 'search',
  'two-sum': 'map', kadane: 'numbers', lis: 'search', knapsack: 'array',
  bfs: 'queue', dfs: 'stack', topological: 'queue', dsu: 'array',
  dijkstra: 'numbers', monotonic: 'stack', gcd: 'numbers', power: 'numbers',
  sieve: 'array', kmp: 'string', fenwick: 'array',
};
const mdn = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/';
const py = 'https://docs.python.org/3.12/library/';
const net = 'https://learn.microsoft.com/en-us/dotnet/api/';
const php = 'https://www.php.net/manual/en/';
const lua = 'https://www.lua.org/manual/5.4/manual.html#';
const sql = 'https://www.sqlite.org/';
const cpp = 'https://eel.is/c++draft/';
const c = 'https://www.gnu.org/software/c-intro-and-ref/manual/html_node/';
const java = 'https://docs.oracle.com/en/java/javase/17/docs/api/java.base/';

function scripts(typed: boolean): Record<Family, Concept> {
  const suffix = typed ? ' TypeScript checks types before execution; the JavaScript runtime behavior is unchanged.' : '';
  return {
    map: note('Missing is not the same as zero', 'Map.get returns undefined for a missing key. Use has when an undefined value could be stored; ?? supplies a default without replacing zero.' + suffix,
      `const counts = new Map${typed ? '<string, number>' : ''}();\ncounts.set("x", 0);\nconsole.log("map:" + (counts.get("x") ?? 9) + ":" + counts.has("y"));`,
      'map:0:false', 'A frequency table must increment the old value; set overwrites it. Object keys use identity, not deep equality.', mdn + 'Map/get'),
    set: note('Set.add does not report a duplicate', 'add returns the Set itself, even when the value is already there. Check has before insertion or compare size before/after; do not treat add as a boolean.' + suffix,
      `const seen = new Set${typed ? '<number>' : ''}();\nseen.add(7);\nconsole.log("set:" + (seen.add(7) === seen) + ":" + seen.size);`,
      'set:true:1', 'Equal-looking objects are different keys unless they are the same object. Numeric set helpers do not promise structural object equality.', mdn + 'Set/add'),
    stack: note('push returns a length, pop returns an item', 'An array can be a last-in-first-out stack. push changes the stack and returns its new length; pop removes and returns the last item.',
      `const stack${typed ? ': number[]' : ''} = [];\nconsole.log("stack:" + stack.push(8) + ":" + stack.pop());`,
      'stack:1:8', 'Popping an empty array returns undefined. Never confuse that with a valid stored value; bracket helpers handle mismatches explicitly.', mdn + 'Array/push'),
    queue: note('Removing the front shifts the rest', 'shift removes and returns the first value, but shifts later array elements. A head index, as in the shipped queue/BFS helpers, avoids repeatedly moving the remaining queue.',
      'const queue = [4, 9];\nlet head = 0;\nconsole.log("queue:" + queue[head++] + ":" + queue[head++]);',
      'queue:4:9', 'A head-index queue retains consumed slots until cleared or compacted. shift on an empty array returns undefined.', mdn + 'Array/shift'),
    heap: note('A sorted array is not a heap implementation', 'JavaScript has no standard PriorityQueue class. The shipped heap helper maintains its own min-heap. Numeric array sorting needs a comparator; default sort compares string forms.',
      'const values = [2, 10];\nconsole.log("heap:" + [...values].sort()[0] + ":" + [...values].sort((a, b) => a - b)[0]);',
      'heap:10:2', 'This tiny sort demonstration is not a heap and does not have heap insertion/removal costs. Do not replace heap operations with a full sort inside a loop.', mdn + 'Array/sort'),
    search: note('Numeric order must be explicit', 'Binary search and two pointers need the same ordering used to sort the input. sort mutates its array; copy first when the original order matters.',
      'const values = [2, 10, 3];\nconst sorted = [...values].sort((a, b) => a - b);\nconsole.log("search:" + sorted.join(",") + ":" + values[1]);',
      'search:2,3,10:10', 'The shipped lower-bound returns an insertion offset, including length when every value is smaller; it does not mean the target was found.', mdn + 'Array/sort'),
    array: note('fill can make rows share one array', 'Filling with one array reuses that reference in every slot. Build each row separately for dynamic-programming tables or graph adjacency lists.',
      `const rows = new Array${typed ? '<number[]>' : ''}(2).fill([]);\nrows[0].push(7);\nconsole.log("array:" + rows[1][0]);`,
      'array:7', 'Use Array.from({length: n}, () => []) for independent rows. A shallow outer copy does not clone nested arrays.', mdn + 'Array/fill'),
    numbers: note('Number stops representing every integer exactly', 'Number is floating point. Past 2^53 - 1, consecutive integers can become equal. BigInt offers integer arithmetic, but these numeric DSA helpers use Number.',
      'const limit = Number.MAX_SAFE_INTEGER;\nconsole.log("numbers:" + (limit + 1 === limit + 2));',
      'numbers:true', 'Check intermediate sums/products, not only input values. BigInt cannot be mixed directly with Number or passed to Math functions.', mdn + 'Number/MAX_SAFE_INTEGER'),
    string: note('String length counts UTF-16 units', 'One emoji can occupy two string positions. String iteration counts code points, while length and indexed access use UTF-16 code units.',
      'const text = "\\u{1F600}";\nconsole.log("string:" + text.length + ":" + [...text].length);',
      'string:2:1', 'KMP offsets in the shipped JavaScript/TypeScript helper are UTF-16 offsets. Code points still are not user-perceived grapheme clusters.', mdn + 'String/length'),
  };
}

export const languageConcepts: Record<LanguageId, Record<Family, Concept>> = {
  javascript: scripts(false),
  typescript: scripts(true),
  python: {
    map: note('get reads; setdefault may insert', 'dict.get(key, default) returns a fallback without creating a key. setdefault inserts its default only when the key is absent.',
      'counts = {}\nprint("map:" + str(counts.get("x", 0)) + ":" + str(len(counts)))\ncounts.setdefault("x", 3)\nprint("map:" + str(counts["x"]))',
      'map:0:0\nmap:3', 'counts[key] raises KeyError when missing. A stored None is not a missing key, and get does not increment a count.', py + 'stdtypes.html#dict.setdefault'),
    set: note('set.add returns None, not success', 'A Python set keeps unique hashable values. add changes the set but returns None, whether or not a duplicate was ignored.',
      'seen = {7}\nprint("set:" + str(seen.add(7)) + ":" + str(len(seen)))',
      'set:None:1', 'Test membership with in. Lists/dictionaries are not hashable keys; set iteration is not a sorted-order promise.', py + 'stdtypes.html#set-types-set-frozenset'),
    stack: note('append and pop return different things', 'list.append returns None. list.pop removes and returns the last element, which is the useful value for a stack-based traversal.',
      'stack = []\nresult = stack.append(8)\nprint("stack:" + str(result) + ":" + str(stack.pop()))',
      'stack:None:8', 'pop on an empty list raises IndexError. Check the stack before removing, as the bracket helper does.', 'https://docs.python.org/3.12/tutorial/datastructures.html#using-lists-as-stacks'),
    queue: note('deque avoids list front-removal costs', 'collections.deque supports fast appends and pops at either end. append adds to the right; popleft returns the oldest value.',
      'from collections import deque\nqueue = deque([4, 9])\nprint("queue:" + str(queue.popleft()) + ":" + str(queue.popleft()))',
      'queue:4:9', 'list.pop(0) moves later elements. A bounded deque(maxlen=...) discards an opposite-end item when full, which can silently lose BFS work.', py + 'collections.html#collections.deque'),
    heap: note('heapq is a min-heap and mutates the list', 'heapify rearranges an existing list in place. heappop removes the smallest value, not the earliest inserted value.',
      'import heapq\nheap = [9, 2, 7]\nheapq.heapify(heap)\nprint("heap:" + str(heapq.heappop(heap)))',
      'heap:2', 'The remaining list is heap-ordered, not fully sorted. Equal-priority tasks need a separate tie-breaker when their payloads cannot be compared.', py + 'heapq.html'),
    search: note('bisect_left gives a position, not membership', 'On sorted input, bisect_left returns the first allowed insertion position, before equal values. It can return len(values).',
      'from bisect import bisect_left\nvalues = [1, 3, 3, 8]\nprint("search:" + str(bisect_left(values, 3)) + ":" + str(bisect_left(values, 9)))',
      'search:1:4', 'For membership, first check position < len(values), then values[position] == target. Inserting into a list still moves items.', py + 'bisect.html#bisect.bisect_left'),
    array: note('Repeated nested lists share their rows', '[[0] * width] * height repeats references to one inner list. Changing one row changes every alias of that row.',
      'rows = [[0] * 2] * 2\nrows[0][0] = 7\nprint("array:" + str(rows[1][0]))',
      'array:7', 'Use [[0] * width for _ in range(height)] for independent rows. This matters for knapsack tables and graph state.', py + 'stdtypes.html#typesseq-common'),
    numbers: note('Integers grow, but / changes the arithmetic', 'Python ints are not limited to 32/64 bits. / produces a float; // performs floor division, which matters for negative values.',
      'print("numbers:" + str(2 ** 80 + 1 > 2 ** 80) + ":" + str(-3 // 2))',
      'numbers:True:-2', 'Large integers still cost time and memory. Do not replace exact integer division with / in GCD or modular-power loops.', py + 'stdtypes.html#numeric-types-int-float-complex'),
    string: note('str positions and encoded bytes are different', 'Python str counts Unicode code points; UTF-8 encoding can use multiple bytes for one code point.',
      'text = "\\U0001F600"\nprint("string:" + str(len(text)) + ":" + str(len(text.encode("utf-8"))))',
      'string:1:4', 'KMP over str uses code-point offsets. Combining sequences may contain several code points for one visible character.', py + 'stdtypes.html#text-sequence-type-str'),
  },
  csharp: {
    map: note('TryGetValue separates missing from a stored zero', 'TryGetValue returns false for a missing key and sets the out value to its type default. For int, that default is zero; the boolean distinguishes absence.',
      'var counts = new Dictionary<string, int>();\nbool found = counts.TryGetValue("x", out int count);\nConsole.WriteLine("map:" + found + ":" + count);',
      'map:False:0', 'The shipped frequency helper reads this default then adds one. The indexer setter adds/overwrites; reading a missing key throws.', net + 'system.collections.generic.dictionary-2.trygetvalue?view=net-8.0'),
    set: note('HashSet.Add reports whether the value was new', 'Add returns true when insertion adds a value, and false when an equal value is already present. You can detect a duplicate in the same operation.',
      'var seen = new HashSet<int>();\nConsole.WriteLine("set:" + seen.Add(7) + ":" + seen.Add(7) + ":" + seen.Count);',
      'set:True:False:1', 'Equality depends on the comparer. A HashSet is not a sorted collection; do not rely on its observed enumeration order.', net + 'system.collections.generic.hashset-1.add?view=net-8.0'),
    stack: note('TryPop handles an empty stack explicitly', 'Pop returns the newest item but throws when empty. TryPop returns a success boolean and supplies the item through out.',
      'var stack = new Stack<int>();\nstack.Push(8);\nbool first = stack.TryPop(out int value);\nConsole.WriteLine("stack:" + first + ":" + value + ":" + stack.TryPop(out _));',
      'stack:True:8:False', 'Do not interpret the out value alone as success: zero is a valid stack value.', net + 'system.collections.generic.stack-1.trypop?view=net-8.0'),
    queue: note('TryDequeue is a non-throwing empty check', 'Queue.Enqueue adds at the back. TryDequeue removes the oldest item and returns false when no item remains.',
      'var queue = new Queue<int>();\nqueue.Enqueue(4);\nbool first = queue.TryDequeue(out int value);\nConsole.WriteLine("queue:" + first + ":" + value + ":" + queue.TryDequeue(out _));',
      'queue:True:4:False', 'Dequeue throws on empty. A queue preserves arrival order, unlike a priority queue.', net + 'system.collections.generic.queue-1.trydequeue?view=net-8.0'),
    heap: note('PriorityQueue removes the lowest priority', 'The element and its priority are separate. A numerically smaller priority is dequeued first, even if its element value is larger.',
      'var heap = new PriorityQueue<string, int>();\nheap.Enqueue("late", 9);\nheap.Enqueue("early", 2);\nConsole.WriteLine("heap:" + heap.Dequeue());',
      'heap:early', 'Equal priorities are not FIFO. Add an explicit tie-breaker if stable order matters. The shipped heap helper uses values as priorities.', net + 'system.collections.generic.priorityqueue-2?view=net-8.0'),
    search: note('BinarySearch is not the shipped lower-bound', 'Array.BinarySearch returns a matching index or the bitwise complement of an insertion position. With duplicates, it need not return the first match.',
      'int result = Array.BinarySearch(new int[] {1, 3, 8}, 4);\nConsole.WriteLine("search:" + result + ":" + ~result);',
      'search:-3:2', 'Only complement negative results. The shipped lower-bound deliberately returns the first not-smaller offset on sorted input.', net + 'system.array.binarysearch?view=net-8.0'),
    array: note('Assigning an array does not clone it', 'Arrays are reference types. Two variables can point at the same elements; Clone makes a shallow array copy.',
      'int[] values = {1, 2};\nint[] alias = values;\nalias[0] = 7;\nConsole.WriteLine("array:" + values[0]);',
      'array:7', 'Nested arrays still share inner objects after a shallow copy. New numeric arrays are zero-initialized, not independent copies of another array.', 'https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/arrays'),
    numbers: note('Make overflow policy explicit', 'unchecked integer addition wraps; checked arithmetic throws on overflow. Widen before an operation when you need a wider result.',
      'int value = int.MaxValue;\nConsole.WriteLine("numbers:" + unchecked(value + 1) + ":" + ((long)value + 1));',
      'numbers:-2147483648:2147483648', 'Casting after an overflowing addition is too late. Some shipped sum helpers already widen to long, but long can also overflow.', 'https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/checked-and-unchecked'),
    string: note('Length counts char units, not visible characters', 'A C# string is UTF-16. A supplementary code point occupies a surrogate pair and contributes two to Length.',
      'string text = "\\U0001F600";\nConsole.WriteLine("string:" + text.Length);',
      'string:2', 'The shipped KMP helper uses char offsets. Rune/code-point handling and grapheme handling are separate choices.', net + 'system.string.length?view=net-8.0'),
  },
  cpp: {
    map: note('operator[] can insert while you read', 'unordered_map[key] creates a value-initialized entry if the key is missing. For int values this inserts zero; find checks without inserting.',
      'std::unordered_map<int, int> counts;\nstd::cout << "map:" << counts[7] << ":" << counts.size() << "\\n";',
      'map:0:1', 'Use find/at when lookup must not change size. Never assume unordered iteration is sorted.', cpp + 'unord.map.elem'),
    set: note('insert returns an iterator and a success flag', 'For a unique unordered_set, the ordinary single-value insert returns a pair. Its second member is false for an existing equivalent value.',
      'std::unordered_set<int> seen;\nauto first = seen.insert(7);\nauto second = seen.insert(7);\nstd::cout << "set:" << first.second << ":" << second.second << ":" << seen.size() << "\\n";',
      'set:1:0:1', 'Hash/equality policies decide equivalence. Insertion can rehash and invalidate iterators; do not keep an iterator across uncontrolled growth.', cpp + 'unord.req'),
    stack: note('pop removes; top reads', 'std::stack::pop returns void. Read top before pop when you need the removed item.',
      'std::stack<int> stack;\nstack.push(8);\nint value = stack.top(); stack.pop();\nstd::cout << "stack:" << value << ":" << stack.empty() << "\\n";',
      'stack:8:1', 'Check empty before top/pop. This differs from Python list.pop and C# Stack.Pop, which return the item.', cpp + 'stack.defn'),
    queue: note('front and pop are separate operations', 'std::queue::front reads the oldest item; pop removes it and returns void.',
      'std::queue<int> queue;\nqueue.push(4); queue.push(9);\nint value = queue.front(); queue.pop();\nstd::cout << "queue:" << value << ":" << queue.front() << "\\n";',
      'queue:4:9', 'Check empty first. Popping does not produce a success boolean or a copy of the value.', cpp + 'queue.defn'),
    heap: note('priority_queue is a max-heap by default', 'The default comparator puts the greatest element at top. A min-heap needs an inverted comparator such as std::greater<int>.',
      'std::priority_queue<int> heap;\nheap.push(2); heap.push(9);\nstd::cout << "heap:" << heap.top() << "\\n";',
      'heap:9', 'The shipped extraction helper already selects std::greater<int> for min-heap behavior. top reads; pop removes and returns void.', cpp + 'priority.queue'),
    search: note('lower_bound returns an iterator', 'On ascending sorted input, lower_bound gives the first element not smaller than the target. Subtract begin to obtain a zero-based offset.',
      'std::vector<int> values = {1, 3, 3, 8};\nstd::cout << "search:" << (std::lower_bound(values.begin(), values.end(), 3) - values.begin()) << "\\n";',
      'search:1', 'The end iterator is a valid insertion position but cannot be dereferenced. The range must be partitioned consistently with the comparator.', cpp + 'lower.bound'),
    array: note('A vector copy owns separate element storage', 'Copying vector<int> copies its integer elements. Updating the copy does not change the original, unlike assigning a C# array reference.',
      'std::vector<int> values = {1, 2};\nauto copy = values;\ncopy[0] = 7;\nstd::cout << "array:" << values[0] << ":" << copy[0] << "\\n";',
      'array:1:7', 'Vectors of pointers still copy pointer values. Growth can invalidate pointers/references into vector storage.', cpp + 'vector.cons'),
    numbers: note('Unsigned wrap is not signed overflow', 'Unsigned arithmetic is modulo its type range. Signed overflow is undefined; do not rely on the same wrap behavior for int/long long.',
      'unsigned int value = std::numeric_limits<unsigned int>::max();\nstd::cout << "numbers:" << (value + 1u) << "\\n";',
      'numbers:0', 'Check sums/products before they overflow. A larger cast must happen before multiplication or addition.', cpp + 'basic.fundamental'),
    string: note('std::string size counts char elements', 'A UTF-8 emoji occupies four bytes in a narrow string. size is not a Unicode code-point or grapheme count.',
      'std::string text = "\\xF0\\x9F\\x98\\x80";\nstd::cout << "string:" << text.size() << "\\n";',
      'string:4', 'KMP over these narrow strings would use byte positions; no native C++ KMP helper ships here. Decoding/normalization is not automatic.', cpp + 'string.capacity'),
  },
  c: {
    map: note('A dense count table is not a general HashMap', 'C has no standard Dictionary class. A small fixed integer domain can use a zero-initialized array with explicit key bounds.',
      'int counts[4] = {0};\nint key = 2;\nif (key >= 0 && key < 4) counts[key]++;\nprintf("map:%d\\n", counts[2]);',
      'map:1', 'This example accepts only keys 0..3. Out-of-bounds indexing is invalid, not a missing-key lookup. General keys need a real table implementation.', c + 'Arrays.html'),
    set: note('A bitmap can explicitly report a duplicate', 'For a bounded integer domain, keep one flag per value. Checking before setting gives your own insertion-result boolean.',
      'unsigned char seen[4] = {0};\nint key = 2;\nint first = !seen[key]; seen[key] = 1;\nint second = !seen[key];\nprintf("set:%d:%d\\n", first, second);',
      'set:1:0', 'These are caller-defined semantics, not a native HashSet.Add API. Validate the domain and allocate enough flags for every allowed key.', c + 'Arrays.html'),
    stack: note('The caller owns capacity and the stack top', 'An array-backed C stack needs an explicit size. Check capacity before push and size before decrementing the top.',
      'int stack[2], size = 0;\nif (size < 2) stack[size++] = 8;\nif (size > 0) printf("stack:%d\\n", stack[--size]);',
      'stack:8', 'C does not automatically grow the array or return a defined empty-stack value. Never read uninitialized elements.', c + 'Arrays.html'),
    queue: note('A head index gives FIFO without shifting', 'Track head and tail explicitly in a caller-owned buffer. Reading queue[head++] consumes the oldest queued entry.',
      'int queue[2] = {4, 9};\nint head = 0, tail = 2;\nif (head < tail) printf("queue:%d\\n", queue[head++]);',
      'queue:4', 'This bounded demonstration is not a reusable ring buffer. Production helpers must check capacity, empty state and index wrap.', c + 'Arrays.html'),
    heap: note('A raw array does not maintain heap order', 'C has no standard priority-queue container. A min-heap must explicitly sift values after insertion/removal; finding a minimum by scanning is a different algorithm.',
      'int values[] = {9, 2, 7};\nint best = 0;\nfor (int i = 1; i < 3; i++) if (values[i] < values[best]) best = i;\nprintf("heap:%d\\n", values[best]);',
      'heap:2', 'This O(n) scan demonstrates the priority direction only. It is not a heap implementation or a claim that a native helper ships for every language.', c + 'Arrays.html'),
    search: note('Track length and the one-past-end position', 'A lower-bound loop may return n when no element is large enough. This is a position, not permission to read values[n].',
      'int values[] = {1, 3, 3, 8};\nint lo = 0, hi = 4;\nwhile (lo < hi) { int mid = lo + (hi - lo) / 2; if (values[mid] < 9) lo = mid + 1; else hi = mid; }\nprintf("search:%d\\n", lo);',
      'search:4', 'The input must be sorted. Carry lengths explicitly when passing arrays into functions; the pointer does not carry its array bound.', c + 'Limitations-of-C-Arrays.html'),
    array: note('An array and a pointer are not interchangeable sizes', 'sizeof(array) / sizeof(array[0]) counts elements only where the actual array type is available. A pointer alias still writes the same storage.',
      'int values[] = {1, 2};\nint *alias = values; alias[0] = 7;\nprintf("array:%zu:%d\\n", sizeof(values) / sizeof(values[0]), values[0]);',
      'array:2:7', 'An array parameter adjusts to a pointer; sizeof(parameter) does not recover the caller length. Prefix outputs need n+1 writable elements.', c + 'Limitations-of-C-Arrays.html'),
    numbers: note('Choose defined unsigned wrap, not signed overflow', 'Unsigned addition wraps modulo its type range. Signed overflow has undefined behavior, so the example deliberately uses unsigned.',
      'unsigned int value = UINT_MAX;\nprintf("numbers:%u\\n", value + 1u);',
      'numbers:0', 'This does not make overflow safe for an algorithm that needs exact sums. Check bounds or use an appropriately wider type first.', c + 'Unsigned-Overflow.html'),
    string: note('C strings are terminated byte sequences', 'A char buffer containing UTF-8 bytes has byte positions. sizeof includes all array elements, including the terminating zero in a string literal.',
      'char text[] = "\\xF0\\x9F\\x98\\x80";\nprintf("string:%zu:%zu\\n", strlen(text), sizeof(text));',
      'string:4:5', 'strlen stops at the first zero byte and requires a valid terminator. It does not count Unicode characters; byte-oriented KMP keeps byte offsets.', c + 'Strings.html'),
  },
  java: {
    map: note('put returns the previous value', 'HashMap.put replaces an existing value and returns its old value. null can mean either no previous mapping or a previous null value.',
      'Map<String, Integer> counts = new HashMap<>();\ncounts.put("x", 3);\nSystem.out.println("map:" + counts.put("x", 7) + ":" + counts.get("x"));',
      'map:3:7', 'Use containsKey when null is meaningful. This reference example is editor-only here; no Java runtime is enabled.', java + 'java/util/Map.html#put(K,V)'),
    set: note('Set.add also reports duplicate insertion', 'HashSet.add returns true only when the set changes. A duplicate equal value returns false, similar to C# HashSet.Add.',
      'Set<Integer> seen = new HashSet<>();\nSystem.out.println("set:" + seen.add(7) + ":" + seen.add(7));',
      'set:true:false', 'Equality uses equals/hashCode, not sorted order. Java guidance is reference/editor-only in this IDE.', java + 'java/util/Set.html#add(E)'),
    stack: note('Deque offers both throwing and empty-safe reads', 'ArrayDeque can be a stack: push adds at the front; pop removes the newest item. pollFirst returns null instead of throwing on empty.',
      'Deque<Integer> stack = new ArrayDeque<>();\nstack.push(8);\nSystem.out.println("stack:" + stack.pop() + ":" + stack.pollFirst());',
      'stack:8:null', 'ArrayDeque rejects null elements, so its null empty result is unambiguous. Editor-only; not locally runtime-qualified.', java + 'java/util/Deque.html'),
    queue: note('offer and poll express FIFO', 'Using offerLast/pollFirst on an ArrayDeque gives FIFO. pollFirst returns null when empty, unlike removeFirst.',
      'Deque<Integer> queue = new ArrayDeque<>();\nqueue.offerLast(4); queue.offerLast(9);\nSystem.out.println("queue:" + queue.pollFirst() + ":" + queue.pollFirst());',
      'queue:4:9', 'Changing the end used for removal changes queue behavior into stack behavior. Java remains editor-only.', java + 'java/util/Deque.html'),
    heap: note('PriorityQueue defaults to the least element', 'With natural integer ordering, poll removes the smallest value. Equal-priority ties are arbitrary, not insertion-stable.',
      'PriorityQueue<Integer> heap = new PriorityQueue<>();\nheap.offer(9); heap.offer(2);\nSystem.out.println("heap:" + heap.poll());',
      'heap:2', 'Its iterator does not promise sorted traversal. This differs from the default C++ max-heap. Editor-only reference.', java + 'java/util/PriorityQueue.html'),
    search: note('A negative binarySearch result encodes insertion', 'Arrays.binarySearch returns -(insertion point)-1 when missing. Duplicate matches need not be the first equal element.',
      'int result = Arrays.binarySearch(new int[] {1, 3, 8}, 4);\nSystem.out.println("search:" + result + ":" + (-result - 1));',
      'search:-3:2', 'Decode only negative results and sort first. The shipped lower-bound concept is first-not-smaller, not arbitrary matching. Editor-only.', java + 'java/util/Arrays.html#binarySearch(int[],int)'),
    array: note('Array assignment copies a reference', 'Two array variables can refer to the same storage. clone copies the array, but object elements inside remain shared references.',
      'int[] values = {1, 2};\nint[] alias = values; alias[0] = 7;\nSystem.out.println("array:" + values[0]);',
      'array:7', 'Allocate independent rows when building nested state. This Java example has not been executed in this IDE.', 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-10.html'),
    numbers: note('Integer addition wraps; widening must come first', 'Java int addition retains the low 32 bits on overflow. Cast an operand to long before adding to obtain a wider result.',
      'int value = Integer.MAX_VALUE;\nSystem.out.println("numbers:" + (value + 1) + ":" + ((long)value + 1));',
      'numbers:-2147483648:2147483648', 'long also has finite width. Math.addExact can detect overflow rather than wrap. Editor-only reference, not a verified Java provider.', 'https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.18.2'),
    string: note('length counts UTF-16 code units', 'A supplementary character has two char units. codePointCount can count its one code point instead.',
      'String text = "\\uD83D\\uDE00";\nSystem.out.println("string:" + text.length() + ":" + text.codePointCount(0, text.length()));',
      'string:2:1', 'Neither is a grapheme-cluster count. Match offsets must use the same units as the source string. Java remains editor-only.', java + 'java/lang/String.html#length()'),
  },
  php: {
    map: note('isset and key existence answer different questions', 'isset is false for a present key whose value is null. array_key_exists is true because the key exists.',
      '$counts = ["x" => null];\necho "map:" . (int)isset($counts["x"]) . ":" . (int)array_key_exists("x", $counts) . "\\n";',
      'map:0:1', 'Use ?? for a null-or-missing fallback, not when null is meaningful. PHP arrays are ordered maps, not a typed Dictionary.', php + 'function.array-key-exists.php'),
    set: note('Array keys can collapse different input types', 'A PHP array can act as a set of keys, but a decimal integer string such as "7" is converted into the integer key 7.',
      '$seen = [];\n$seen[7] = true; $seen["7"] = true;\necho "set:" . count($seen) . "\\n";',
      'set:1', 'Do not use this representation when integer 7 and string "7" must remain distinct. "07" is a different string key.', php + 'language.types.array.php'),
    stack: note('array_pop returns null on empty', 'array_pop removes and returns the last value. On empty it returns null, which can also be a deliberately stored value.',
      '$stack = [8];\necho "stack:" . array_pop($stack) . ":" . (int)(array_pop($stack) === null) . "\\n";',
      'stack:8:1', 'Use a size check when null is a legitimate item. array_push returns the new length, not an insertion-success boolean.', php + 'function.array-pop.php'),
    queue: note('SplQueue gives explicit queue operations', 'enqueue adds a value at the back and dequeue removes the oldest value. It avoids expressing every queue operation as an array front shift.',
      '$queue = new SplQueue();\n$queue->enqueue(4); $queue->enqueue(9);\necho "queue:" . $queue->dequeue() . ":" . $queue->dequeue() . "\\n";',
      'queue:4:9', 'Check isEmpty before removing. The shipped FIFO helper also uses SplQueue; a queue does not sort values by priority.', php + 'splqueue.dequeue.php'),
    heap: note('SplPriorityQueue is a max-heap', 'The largest priority is extracted first. Data and priority are separate, and equal-priority ordering is undefined.',
      '$heap = new SplPriorityQueue();\n$heap->insert("low", 2); $heap->insert("high", 9);\necho "heap:" . $heap->extract() . "\\n";',
      'heap:high', 'Default extraction returns the data. A min-heap requires an appropriate comparison policy; do not import Python/C# priority assumptions.', php + 'class.splpriorityqueue.php'),
    search: note('Index zero is not false', 'array_search returns a key or false. A match at integer key 0 is false-like, so compare with !== false.',
      '$index = array_search(7, [7, 9], true);\necho "search:" . (int)($index !== false) . ":" . $index . "\\n";',
      'search:1:0', 'The true third argument requests strict comparison. This linear search is not binary lower-bound; sorted positional helpers have a different contract.', php + 'function.array-search.php'),
    array: note('Value assignment differs from reference assignment', 'Ordinary PHP array assignment has value semantics. Modifying the copied array does not change the original; =& explicitly creates an alias.',
      '$values = [1, 2];\n$copy = $values; $copy[0] = 7;\necho "array:" . $values[0] . ":" . $copy[0] . "\\n";',
      'array:1:7', 'Object values and explicit references inside arrays require extra care. Numeric keys need not be contiguous after removal.', php + 'language.types.array.php'),
    numbers: note('Integer overflow changes the result to float', 'When PHP arithmetic exceeds its platform integer range, the result becomes floating point rather than an arbitrary-size exact integer.',
      '$value = PHP_INT_MAX + 1;\necho "numbers:" . gettype($value) . "\\n";',
      'numbers:double', 'Float precision can lose integer distinctions. PHP_INT_SIZE is platform-specific; do not hardcode a 64-bit assumption.', php + 'language.types.integer.php#language.types.integer.overflow'),
    string: note('strlen counts bytes', 'A UTF-8 emoji takes four bytes. PHP string indexing and strlen do not automatically operate on Unicode code points.',
      '$text = "\\xF0\\x9F\\x98\\x80";\necho "string:" . strlen($text) . "\\n";',
      'string:4', 'Byte-oriented KMP returns byte offsets. Do not assume optional multibyte/grapheme extensions are installed in the browser runtime.', php + 'function.strlen.php'),
  },
  lua: {
    map: note('nil deletes a key; false is still a value', 'A missing table key reads as nil. Assigning nil removes the key, while false remains stored and must not be mistaken for absence.',
      'local counts = {x = false}\nprint("map:" .. tostring(counts.x ~= nil))\ncounts.x = nil\nprint("map:" .. tostring(counts.x == nil))',
      'map:true\nmap:true', 'The expression value or fallback also replaces false. Use an explicit nil test when false is meaningful.', lua + '2.1'),
    set: note('Table-backed membership needs an explicit check', 'Use table keys with true values as a set. Read the old membership before assignment if you need an insertion-result boolean.',
      'local seen = {[7] = true}\nlocal fresh = seen[7] == nil\nseen[7] = true\nprint("set:" .. tostring(fresh))',
      'set:false', 'This is a chosen representation, not a native HashSet.Add method. Tables used as keys compare by identity.', lua + '2.1'),
    stack: note('table.remove defaults to the last position', 'For a dense one-based sequence, appending with stack[#stack+1] and removing the last value implements a stack.',
      'local stack = {}\nstack[#stack + 1] = 8\nprint("stack:" .. table.remove(stack))',
      'stack:8', 'Keep the sequence dense. Introducing nil holes makes # unsuitable as a reliable item count.', lua + 'pdf-table.remove'),
    queue: note('Front removal shifts values; head indices do not', 'A queue can consume a dense table with a separate head index. This avoids table.remove(queue, 1) moving all later values.',
      'local queue = {4, 9}\nlocal head = 1\nlocal value = queue[head]; head = head + 1\nprint("queue:" .. value .. ":" .. queue[head])',
      'queue:4:9', 'If consumed slots are set to nil, track tail separately; # on a table with holes is not a queue size.', lua + 'pdf-table.remove'),
    heap: note('table.sort is not a priority-queue API', 'Lua 5.4 offers table.sort but no standard heap container. Sorting a dense numeric sequence puts its smallest value first.',
      'local values = {9, 2, 7}\ntable.sort(values)\nprint("heap:" .. values[1])',
      'heap:2', 'This example sorts the whole sequence; it is not an efficient heap operation. table.sort is not stable for equivalent elements.', lua + 'pdf-table.sort'),
    search: note('Table positions and helper offsets differ', 'Lua sequence positions start at 1. The shipped lower-bound helper deliberately returns a zero-based offset for cross-language consistency.',
      'local values = {1, 3, 3, 8}\nlocal lo, hi = 1, #values + 1\nwhile lo < hi do local mid = lo + (hi - lo) // 2; if values[mid] < 3 then lo = mid + 1 else hi = mid end end\nprint("search:" .. lo .. ":" .. (lo - 1))',
      'search:2:1', 'The one-past-end position must not be read as an element. Search dense sorted sequences, not arbitrary tables with nil holes.', lua + '3.4.7'),
    array: note('A table assignment shares storage', 'Assigning one table variable to another copies the reference. Both names see changes to the same elements.',
      'local values = {1, 2}\nlocal alias = values\nalias[1] = 7\nprint("array:" .. values[1])',
      'array:7', 'Tables with holes have ambiguous borders for #. Explicitly copy elements when you need independent DP or graph state.', lua + '2.1'),
    numbers: note('Integer overflow wraps in Lua 5.4', 'Integer arithmetic wraps at the configured integer range. math.maxinteger describes that build; floats are a separate numeric subtype.',
      'print("numbers:" .. tostring(math.maxinteger + 1 == math.mininteger) .. ":" .. (-3 // 2))',
      'numbers:true:-2', 'Integer width is build-configurable. / gives floating-point division; // floors. Do not assume mathematical exactness after overflow.', lua + '2.1'),
    string: note('# counts bytes; utf8.len counts code points', 'Lua strings are byte sequences. The UTF-8 library can count valid encoded characters without changing the string indexing convention.',
      'local text = "\\240\\159\\152\\128"\nprint("string:" .. #text .. ":" .. utf8.len(text))',
      'string:4:1', 'String positions remain one-based byte offsets. Invalid UTF-8 makes utf8.len report failure and an error position, not a valid count.', lua + 'pdf-utf8.len'),
  },
  sql: {
    map: note('Relational aggregation replaces dictionary mutation', 'SQLite frequency tables use GROUP BY and COUNT, not a mutable Dictionary object. COUNT(*) counts rows, including rows whose value is NULL.',
      "WITH data(value) AS (VALUES (7),(7),(NULL))\nSELECT 'map:' || COUNT(*) || ':' || COUNT(value) AS result FROM data;",
      'map:3:2', 'COUNT(value) skips NULL. The shipped frequency query groups rows; there is no TryGetValue return boolean.', sql + 'lang_aggfunc.html'),
    set: note('DISTINCT and UNIQUE treat NULL differently', 'SELECT DISTINCT collapses repeated NULL rows to one result. A UNIQUE column can contain multiple NULL values under standard SQLite behavior.',
      "WITH data(value) AS (VALUES (7),(7),(NULL),(NULL))\nSELECT 'set:' || COUNT(*) AS result FROM (SELECT DISTINCT value FROM data);",
      'set:2', 'A relational result is not HashSet.Add. This example includes one 7 and one NULL; DISTINCT alone does not promise sorted output.', sql + 'nulls.html'),
    stack: note('Stack-like selection needs an explicit order', 'Rows have no automatic stack order. ORDER BY position DESC LIMIT 1 chooses the newest position; it does not remove that row.',
      "WITH stack(position,value) AS (VALUES (1,4),(2,9))\nSELECT 'stack:' || value AS result FROM stack ORDER BY position DESC LIMIT 1;",
      'stack:9', 'A procedural pop would also require deletion and transaction design. This read-only relational demonstration is not a native stack helper.', sql + 'lang_select.html#orderby'),
    queue: note('FIFO is a query contract, not row storage order', 'ORDER BY arrival ASC chooses the oldest queued row. Add a unique tie-breaker when timestamps/positions can be equal.',
      "WITH queue(arrival,value) AS (VALUES (2,9),(1,4))\nSELECT 'queue:' || value AS result FROM queue ORDER BY arrival ASC LIMIT 1;",
      'queue:4', 'Selecting does not dequeue/delete a row. Without ORDER BY, returned order is undefined; there is no native Queue class.', sql + 'lang_select.html#orderby'),
    heap: note('Priority ordering is not a heap object', 'ORDER BY priority ASC LIMIT 1 selects the smallest priority. SQLite may use an index or sort, depending on schema and query plan.',
      "WITH tasks(priority,value) AS (VALUES (9,'late'),(2,'early'))\nSELECT 'heap:' || value AS result FROM tasks ORDER BY priority ASC LIMIT 1;",
      'heap:early', 'This does not promise O(log n) heap operations or remove the selected row. Add a tie-breaker for deterministic equal-priority results.', sql + 'lang_select.html#orderby'),
    search: note('Lower-bound can be expressed as a count', 'For sorted-position semantics, counting rows with value < target gives the number of smaller values, including repeated values.',
      "WITH data(value) AS (VALUES (1),(3),(3),(8))\nSELECT 'search:' || COUNT(*) AS result FROM data WHERE value < 3;",
      'search:1', 'This is a relational result, not proof of a binary-search execution plan. NULL comparisons are unknown and need an explicit policy.', sql + 'lang_expr.html'),
    array: note('Empty SUM is NULL, not zero', 'SUM ignores NULL inputs and returns NULL when there are no non-NULL inputs. COALESCE can supply an explicit zero for an empty prefix/range.',
      "WITH data(value) AS (VALUES (1))\nSELECT 'array:' || COALESCE(SUM(value),0) AS result FROM data WHERE 0;",
      'array:0', 'The shipped SQL prefix query omits the procedural leading-zero element. SQL rows do not have zero-based array subscripts.', sql + 'lang_aggfunc.html#sumunc'),
    numbers: note('Scalar integer overflow promotes to REAL', 'SQLite scalar integer addition uses floating point when the integer result overflows. That can lose integer precision.',
      "SELECT 'numbers:' || typeof(9223372036854775807 + 1) AS result;",
      'numbers:real', 'SUM over integer inputs instead raises an integer-overflow error. Scalar arithmetic and aggregate SUM are not interchangeable overflow policies.', sql + 'lang_expr.html#operators_and_parse_affecting_attributes'),
    string: note('Text length and BLOB length use different units', 'length(TEXT) counts Unicode code points before the first NUL. length(BLOB) counts bytes.',
      "SELECT 'string:' || length(char(128512)) || ':' || length(CAST(char(128512) AS BLOB)) AS result;",
      'string:1:4', 'Code points are not grapheme clusters. SQLite substr uses one-based positions; a procedural KMP helper is not implied.', sql + 'lang_corefunc.html#length'),
  },
};

export function conceptProgram(language: LanguageId, snippets: string[]): string {
  const indent = (value: string) => value.split('\n').map(line => `    ${line}`).join('\n');
  if (language === 'python') return snippets.map((value, i) => `def cotg_concept_${i}():\n${indent(value)}\ncotg_concept_${i}()\n`).join('\n');
  if (language === 'lua') return snippets.map(value => `do\n${indent(value)}\nend\n`).join('\n');
  if (language === 'sql') return snippets.join('\n\n') + '\n';
  const body = snippets.map(value => `{\n${indent(value)}\n}`).join('\n');
  if (language === 'csharp') return `using System;\nusing System.Collections.Generic;\nclass Program {\nstatic void Main() {\n${body}\n}\n}\n`;
  if (language === 'java') return `import java.util.*;\npublic class Main {\npublic static void main(String[] args) {\n${body}\n}\n}\n`;
  if (language === 'c') return `#include <stdio.h>\n#include <string.h>\n#include <limits.h>\nint main(void) {\n${body}\nreturn 0;\n}\n`;
  if (language === 'cpp') return `#include <iostream>\n#include <string>\n#include <vector>\n#include <unordered_map>\n#include <unordered_set>\n#include <stack>\n#include <queue>\n#include <algorithm>\n#include <limits>\nint main() {\n${body}\n}\n`;
  return (language === 'php' ? '<?php\n' : '') + body + '\n';
}

export function languageConcept(block: string, language: LanguageId) {
  const family = blockConceptFamily[block];
  if (!family) throw new Error(`Unknown DSA block: ${block}`);
  const concept = languageConcepts[language][family];
  return { ...concept, family, source: conceptProgram(language, [concept.snippet]) };
}

export function languageConceptText(block: string, title: string, language: LanguageId, native: boolean): string {
  const concept = languageConcept(block, language);
  return `${title} / ${languageFor(language).name}\n${language === 'java' ? 'Editor-only reference. No Java runtime is enabled.' : native ? 'Additional language concept; not a replacement for the shipped helper.' : 'No native helper ships for this selection. This is a separate language concept.'}\n\n${concept.title}\n\n${concept.explanation}\n\nStandalone example (nothing runs automatically):\n${concept.source}\nExpected observation:\n${concept.expected}\n\nWatch out:\n${concept.caution}`;
}

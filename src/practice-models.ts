import type { LanguageId } from './languages.ts';

export function integer(value: number, label: string, min: number, max: number) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new Error(`${label} must be an integer from ${min} to ${max}.`);
  return value;
}

export interface GeneratorOptions {
  kind: 'array' | 'sorted' | 'duplicates' | 'matrix' | 'string' | 'graph';
  seed: number;
  count: number;
  columns: number;
  edges: number;
  min: number;
  max: number;
}
export function generateInput(options: GeneratorOptions): string {
  let seed = integer(options.seed, 'Seed', 0, 0xffffffff);
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
  const count = integer(options.count, 'Size', options.kind === 'graph' ? 2 : 1, options.kind === 'graph' ? 50 : options.kind === 'matrix' ? 20 : 200);
  if (options.kind === 'string') return Array.from({ length: count }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(random() * 26)]).join('') + '\n';
  if (options.kind === 'graph') {
    const edges = integer(options.edges, 'Edges', 0, Math.min(200, count * (count - 1) / 2));
    const pairs: [number, number][] = [];
    for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) pairs.push([a, b]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }
    return `${count} ${edges}\n` + pairs.slice(0, edges).map(pair => pair.join(' ')).join('\n') + (edges ? '\n' : '');
  }
  const min = integer(options.min, 'Minimum', -1000000, 1000000);
  const max = integer(options.max, 'Maximum', min, 1000000);
  const value = () => min + Math.floor(random() * ((options.kind === 'duplicates' ? Math.min(max, min + 2) : max) - min + 1));
  if (options.kind === 'matrix') {
    const columns = integer(options.columns, 'Columns', 1, 20);
    return `${count} ${columns}\n` + Array.from({ length: count }, () => Array.from({ length: columns }, value).join(' ')).join('\n') + '\n';
  }
  if (!['array', 'sorted', 'duplicates'].includes(options.kind)) throw new Error('Unknown input shape.');
  const values = Array.from({ length: count }, value);
  if (options.kind === 'sorted') values.sort((a, b) => a - b);
  return `${count}\n${values.join(' ')}\n`;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export function parseSample(text: string): Json {
  if (text.length > 16000) throw new Error('Sample JSON is limited to 16,000 characters.');
  const parsed: unknown = JSON.parse(text);
  let nodes = 0;
  function check(value: unknown, depth: number): asserts value is Json {
    if (++nodes > 2000 || depth > 12) throw new Error('Sample exceeds 2,000 values or 12 levels.');
    if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) throw new Error('Numbers must be finite; integers must fit JavaScript safe-integer precision.');
    if (Array.isArray(value)) for (const child of value) check(child, depth + 1);
    else if (value !== null && typeof value === 'object') for (const child of Object.values(value)) check(child, depth + 1);
  }
  check(parsed, 0);
  return parsed;
}
export function nativeLiteral(text: string, language: LanguageId): string {
  const root = parseSample(text);
  const quote = (value: string) => JSON.stringify(value);
  function emit(value: Json): string {
    if (value === null) {
      if (language === 'lua') throw new Error('Lua has no lossless JSON null in tables. Remove null values or choose a representation deliberately.');
      if (language === 'c' || language === 'cpp') throw new Error('C/C++ conversion supports integer arrays and scalar numbers, booleans or ASCII strings, not null.');
      return language === 'python' ? 'None' : language === 'sql' ? 'NULL' : 'null';
    }
    if (typeof value === 'boolean') return language === 'python' ? (value ? 'True' : 'False') : language === 'sql' || language === 'c' ? (value ? '1' : '0') : String(value);
    if (typeof value === 'number') {
      if ((language === 'c' || language === 'cpp') && (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)) throw new Error('C/C++ numeric samples must fit a signed 32-bit integer.');
      if ((language === 'csharp' || language === 'java') && Number.isInteger(value) && Math.abs(value) > 2147483647) return `${value}L`;
      return Object.is(value, -0) ? '-0.0' : String(value);
    }
    if (typeof value === 'string') {
      if (language === 'sql') {
        if (value.includes('\0')) throw new Error('SQLite string literals cannot contain NUL; use a deliberately encoded blob instead.');
        return `'${value.replaceAll("'", "''")}'`;
      }
      if (language === 'php') {
        if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) throw new Error('PHP conversion does not support control characters other than newline, carriage return and tab.');
        return `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
      }
      if (language === 'lua') {
        if (Array.from(value).some(char => char.codePointAt(0)! >= 0xd800 && char.codePointAt(0)! <= 0xdfff)) throw new Error('Lua conversion cannot preserve an unpaired UTF-16 surrogate.');
        return quote(value).replace(/\\u([0-9a-f]{4})/gi, (_all, code: string) => `\\u{${code}}`);
      }
      if (language === 'c' || language === 'cpp') {
        if (/[^\x00-\x7f]/.test(value)) throw new Error('C/C++ string conversion supports ASCII only; choose an explicit encoding for other characters.');
        return '"' + Array.from(value, char => char === '"' || char === '\\' ? `\\${char}` : char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 ? `\\${char.charCodeAt(0).toString(8).padStart(3, '0')}` : char).join('') + '"';
      }
      return quote(value);
    }
    if (Array.isArray(value)) {
      if (language === 'sql') throw new Error('SQLite conversion supports scalar literals. Use JSON functions explicitly for arrays and objects.');
      if (language === 'c' || language === 'cpp') {
        if (!value.every(item => typeof item === 'number' && Number.isInteger(item))) throw new Error('C/C++ arrays must contain only signed 32-bit integers.');
        if (language === 'c' && !value.length) throw new Error('An empty C array needs an explicit size/representation; no zero-length extension is generated.');
        return `${language === 'c' ? '(int[])' : 'std::vector<int>'}{${value.map(emit).join(', ')}}`;
      }
      const body = value.map(emit).join(', ');
      return language === 'lua' ? `{${body}}` : language === 'csharp' ? `new object?[] { ${body} }` : language === 'java' ? `new Object[] { ${body} }` : `[${body}]`;
    }
    if (language === 'c' || language === 'cpp' || language === 'csharp' || language === 'java' || language === 'sql') throw new Error('Objects are not converted for this target. Choose a deliberately typed structure or convert an array/scalar.');
    const entries = Object.entries(value);
    if (language === 'lua') return `{${entries.map(([key, child]) => `[${emit(key)}] = ${emit(child)}`).join(', ')}}`;
    if (language === 'php') return `(object) [${entries.map(([key, child]) => `${emit(key)} => ${emit(child)}`).join(', ')}]`;
    return `{${entries.map(([key, child]) => `${language === 'python' ? quote(key) : `[${quote(key)}]`}: ${emit(child)}`).join(', ')}}`;
  }
  const output = emit(root);
  if (output.length > 64000) throw new Error('Converted expression exceeds 64,000 characters.');
  return output;
}

export interface TraceStep { explanation: string; state: Record<string, unknown> }
export function algorithmTrace(kind: string, text: string, target: number): TraceStep[] {
  const parsed = parseSample(text);
  if (!Array.isArray(parsed)) throw new Error('Supply a JSON array.');
  const steps: TraceStep[] = [];
  if (kind === 'bfs') {
    if (!parsed.length || parsed.length > 24) throw new Error('BFS accepts 1..24 adjacency lists.');
    const adjacency = parsed.map(row => {
      if (!Array.isArray(row) || row.length > 24) throw new Error('Each vertex needs an array of at most 24 neighbors.');
      return row.map(value => {
        if (typeof value !== 'number') throw new Error('Neighbors must be vertex numbers.');
        return integer(value, 'Neighbor', 0, parsed.length - 1);
      });
    });
    integer(target, 'Source vertex', 0, adjacency.length - 1);
    const distance = adjacency.map(() => -1), queue = [target];
    distance[target] = 0;
    steps.push({ explanation: 'Start a ripple at the source. Mark it before adding neighbors.', state: { source: target, queue: [...queue], distance: [...distance] } });
    for (let head = 0; head < queue.length; head++) {
      const vertex = queue[head], discovered: number[] = [];
      for (const neighbor of adjacency[vertex]) if (distance[neighbor] === -1) {
        distance[neighbor] = distance[vertex] + 1; queue.push(neighbor); discovered.push(neighbor);
      }
      steps.push({ explanation: `Visit ${vertex}; add only unseen neighbors. Every edge costs one step.`, state: { vertex, discovered, queue: queue.slice(head + 1), distance: [...distance] } });
    }
    steps.push({ explanation: 'Done. Distances count edges; -1 means unreachable.', state: { distance: [...distance] } });
    return steps;
  }
  if (parsed.length > 32 || !parsed.every(value => typeof value === 'number' && Number.isSafeInteger(value) && Math.abs(value) <= 1000000)) throw new Error('Use at most 32 integers, each from -1,000,000 to 1,000,000.');
  const values = parsed as number[];
  if (kind === 'prefix') {
    const prefix = [0];
    steps.push({ explanation: 'An empty box has total zero. Keep that leading zero.', state: { values, prefix: [...prefix] } });
    values.forEach((value, index) => {
      prefix.push(prefix[index] + value);
      steps.push({ explanation: `Add item ${index} (${value}) to the previous running total.`, state: { index, value, prefix: [...prefix] } });
    });
    steps.push({ explanation: 'Done. The total for [left, right) is prefix[right] - prefix[left].', state: { prefix: [...prefix] } });
    return steps;
  }
  if (kind !== 'lower-bound') throw new Error('Unknown trace algorithm.');
  integer(target, 'Target', -1000000, 1000000);
  if (values.some((value, index) => index > 0 && value < values[index - 1])) throw new Error('Binary search needs ascending input; this explorer will not sort it silently.');
  let low = 0, high = values.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    steps.push({ explanation: values[middle] < target ? 'The middle value is too small. Discard it and everything before it.' : 'The middle is large enough. Keep it as a candidate and look to its left.', state: { values, target, low, high, middle, middleValue: values[middle] } });
    if (values[middle] < target) low = middle + 1;
    else high = middle;
  }
  steps.push({ explanation: 'Done. This is the first position with value >= target, or the array length. Check equality if you need an exact match.', state: { values, target, index: low, exactMatch: low < values.length && values[low] === target } });
  return steps;
}

export const patternQuestions = [
  { id: 'memory', title: 'Remember values', choices: [
    { id: 'count', title: 'I need duplicate counts', pattern: 'frequency', reason: 'A frequency map retains how many times each value appears.' },
    { id: 'seen', title: 'I only need membership', pattern: 'set', reason: 'A set remembers membership, not duplicate counts.' },
  ] },
  { id: 'pair', title: 'Find two values with a target sum', choices: [
    { id: 'original', title: 'Keep original unsorted positions', pattern: 'two-sum', reason: 'Check the complement before inserting the current value so one item is never reused.' },
    { id: 'sorted', title: 'Input is already sorted', pattern: 'two-pointers', reason: 'Sorted values let the two endpoints move monotonically; indices refer to the sorted input.' },
  ] },
  { id: 'range', title: 'Answer many range sums', choices: [
    { id: 'fixed', title: 'Values never change', pattern: 'prefix', reason: 'Build prefix totals once, then subtract two endpoints per half-open query.' },
    { id: 'updates', title: 'Values receive point updates', pattern: 'fenwick', reason: 'A Fenwick tree keeps prefix queries and point updates logarithmic.' },
  ] },
  { id: 'path', title: 'Find shortest graph distances', choices: [
    { id: 'unit', title: 'Every edge costs one', pattern: 'bfs', reason: 'FIFO layers reach a vertex in the fewest edges when every edge has the same cost.' },
    { id: 'positive', title: 'Small/dense graph, non-negative weights', pattern: 'dijkstra', reason: 'The shipped dense Dijkstra variant uses a matrix and O(V squared) time.' },
    { id: 'negative', title: 'Some weights are negative', pattern: '', reason: 'No suitable shortest-path helper is shipped for negative weights. Do not apply Dijkstra; study Bellman-Ford and negative cycles.' },
  ] },
  { id: 'subarray', title: 'Maximize a contiguous sum', choices: [
    { id: 'fixed', title: 'Exactly k consecutive elements', pattern: 'window', reason: 'A fixed-size window updates its sum by removing one value and adding the next.' },
    { id: 'any', title: 'Any non-empty length', pattern: 'kadane', reason: 'Kadane chooses between extending the previous sum and starting at the current value, including all-negative inputs.' },
  ] },
  { id: 'connections', title: 'Answer graph connectivity', choices: [
    { id: 'static', title: 'Explore a fixed graph from one source', pattern: 'dfs', reason: 'Iterative DFS marks reachable vertices; this does not promise shortest routes.' },
    { id: 'add', title: 'Repeatedly add undirected connections', pattern: 'dsu', reason: 'Union-find merges components efficiently, but does not support arbitrary edge deletion or recover paths.' },
  ] },
] as const;
export function recommendPattern(goal: string, condition: string) {
  const question = patternQuestions.find(item => item.id === goal);
  const choice = question?.choices.find(item => item.id === condition);
  if (!choice) throw new Error('Choose a supported goal and condition.');
  return choice;
}

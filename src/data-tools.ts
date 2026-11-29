import { integer, parseSample } from './practice-models.ts';

export function graphWorkbench(text: string, count: number, direction: string, weightMode: string, format: string): string {
  integer(count, 'Vertices', 1, 100);
  if (!['directed', 'undirected'].includes(direction) || !['weighted', 'unweighted'].includes(weightMode)
    || !['adjacency', 'edge-list', 'analysis'].includes(format)) throw new Error('Choose supported graph settings.');
  const parsed = parseSample(text), weighted = weightMode === 'weighted', directed = direction === 'directed';
  if (!Array.isArray(parsed) || parsed.length > 200) throw new Error('Supply a JSON edge array with at most 200 edges.');
  const edges = parsed.map(row => {
    if (!Array.isArray(row) || row.length !== (weighted ? 3 : 2) || !row.every(item => typeof item === 'number')) {
      throw new Error(weighted ? 'Each weighted edge needs [from, to, integerWeight].' : 'Each edge needs [from, to].');
    }
    return [
      integer(row[0] as number, 'From vertex', 0, count - 1),
      integer(row[1] as number, 'To vertex', 0, count - 1),
      weighted ? integer(row[2] as number, 'Weight', -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) : 1,
    ] as const;
  });
  const adjacent: [number, number][][] = Array.from({ length: count }, () => []);
  const incoming = Array<number>(count).fill(0), parents = Array.from({ length: count }, (_, index) => index);
  const root = (vertex: number): number => {
    while (parents[vertex] !== vertex) vertex = parents[vertex];
    return vertex;
  };
  const seen = new Set<string>();
  let selfLoops = 0, parallelEdges = 0, undirectedCycle = false;
  for (const [from, to, weight] of edges) {
    adjacent[from].push([to, weight]); incoming[to]++;
    if (!directed) { adjacent[to].push([from, weight]); incoming[from]++; }
    if (from === to) selfLoops++;
    const key = directed ? `${from}:${to}` : `${Math.min(from, to)}:${Math.max(from, to)}`;
    if (seen.has(key)) parallelEdges++;
    seen.add(key);
    const a = root(from), b = root(to);
    if (a === b) undirectedCycle = true;
    else parents[b] = a;
  }
  if (format === 'edge-list') return `${count} ${edges.length}\n` + edges.map(edge => edge.slice(0, weighted ? 3 : 2).join(' ')).join('\n') + (edges.length ? '\n' : '');
  if (format === 'adjacency') return JSON.stringify(adjacent.map(row => weighted ? row : row.map(([neighbor]) => neighbor)), null, 2);
  const components = new Map<number, number[]>();
  for (let vertex = 0; vertex < count; vertex++) {
    const group = root(vertex);
    if (!components.has(group)) components.set(group, []);
    components.get(group)!.push(vertex);
  }
  const degree = [...incoming], order = incoming.flatMap((value, index) => value === 0 ? [index] : []);
  for (let head = 0; head < order.length; head++) for (const [neighbor] of adjacent[order[head]]) {
    if (--degree[neighbor] === 0) order.push(neighbor);
  }
  const cyclic = directed ? order.length !== count : undirectedCycle;
  return JSON.stringify({
    vertices: count, edges: edges.length, direction, weightMode, selfLoops, parallelEdges, cyclic,
    componentMeaning: directed ? 'Weak connectivity: ignore edge directions.' : 'Undirected connectivity.',
    components: [...components.values()],
    isolatedVertices: adjacent.flatMap((row, vertex) => !row.length && incoming[vertex] === 0 ? [vertex] : []),
    ...(directed ? { inDegree: incoming, outDegree: adjacent.map(row => row.length), topologicalOrder: cyclic ? null : order }
      : { degree: adjacent.map(row => row.length), note: 'An undirected self-loop contributes two adjacency incidences and degree two. Parallel edges are preserved.' }),
  }, null, 2);
}

function tableShape(rows: string[][]) {
  if (rows.length > 200 || rows.some(row => row.length > 64) || rows.reduce((sum, row) => sum + row.length, 0) > 2000) {
    throw new Error('Tables are limited to 200 rows, 64 columns and 2,000 cells.');
  }
  if (rows.some(row => row.length !== rows[0].length)) throw new Error('Every table row must have the same number of columns.');
  return rows;
}

function parseTable(text: string, delimiter: string): string[][] {
  if (!text.length) return [];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', state: 'plain' | 'quoted' | 'closed' = 'plain', boundary = false;
  const field = () => { row.push(cell); cell = ''; state = 'plain'; };
  const record = () => { field(); rows.push(row); row = []; tableShape(rows); };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    boundary = false;
    if (state === 'quoted') {
      if (char === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else state = 'closed';
      } else cell += char;
    } else if (char === delimiter) field();
    else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      record(); boundary = true;
    } else if (char === '"' && state === 'plain' && !cell) state = 'quoted';
    else {
      if (state === 'closed' || char === '"') throw new Error('Malformed table quoting: quote whole fields and double embedded quotes.');
      cell += char;
    }
    if (row.length > 64) throw new Error('Tables are limited to 64 columns.');
  }
  if (state === 'quoted') throw new Error('Unclosed quoted table field.');
  if (!boundary) record();
  return tableShape(rows);
}

function validateHeaders(headers: string[]) {
  if (!headers.length || headers.some(header => !header.trim()) || new Set(headers).size !== headers.length) {
    throw new Error('Header objects require unique, nonempty column names.');
  }
}

export function convertTable(text: string, direction: string, delimiter: string, layout: string): string {
  if (text.length > 32000) throw new Error('Table input is limited to 32,000 characters.');
  if (!['to-json', 'from-json'].includes(direction) || ![',', '\t'].includes(delimiter) || !['rows', 'objects'].includes(layout)) {
    throw new Error('Choose supported table conversion settings.');
  }
  if (direction === 'to-json') {
    const rows = parseTable(text, delimiter);
    if (layout === 'rows') return JSON.stringify(rows, null, 2);
    if (!rows.length) throw new Error('Header-object conversion requires a header row.');
    const [headers, ...data] = rows;
    validateHeaders(headers);
    return JSON.stringify(data.map(row => Object.fromEntries(headers.map((header, index) => [header, row[index]]))), null, 2);
  }
  const parsed = parseSample(text);
  if (!Array.isArray(parsed)) throw new Error('Supply a JSON array of string rows or string-valued objects.');
  let rows: string[][];
  if (layout === 'rows') rows = parsed.map(row => {
    if (!Array.isArray(row) || !row.length || !row.every(cell => typeof cell === 'string')) throw new Error('JSON rows need nonempty arrays of strings; values are never coerced.');
    return row as string[];
  });
  else {
    const first = parsed[0];
    if (first === null || typeof first !== 'object' || Array.isArray(first)) throw new Error('JSON object tables need at least one string-valued object.');
    const headers = Object.keys(first);
    validateHeaders(headers);
    rows = [headers, ...parsed.map(row => {
      if (row === null || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== headers.length
        || !headers.every(header => Object.hasOwn(row, header) && typeof row[header] === 'string')) {
        throw new Error('Every object must have the same own keys and string values.');
      }
      return headers.map(header => row[header] as string);
    })];
  }
  tableShape(rows);
  const quote = (value: string) => !value || value.includes(delimiter) || /["\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  const result = rows.map(row => row.map(quote).join(delimiter)).join('\r\n');
  if (result.length > 32000) throw new Error('Converted table exceeds 32,000 characters.');
  return result;
}

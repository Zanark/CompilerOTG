import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertTable, graphWorkbench } from '../src/data-tools.ts';

test('graph conversion preserves weighted multiedges, self-loop incidences and isolated vertices', () => {
  const edges = '[[0,1,-2],[0,1,7],[1,1,4]]';
  assert.deepEqual(JSON.parse(graphWorkbench(edges, 3, 'undirected', 'weighted', 'adjacency')), [
    [[1, -2], [1, 7]], [[0, -2], [0, 7], [1, 4], [1, 4]], [],
  ]);
  const analysis = JSON.parse(graphWorkbench(edges, 3, 'undirected', 'weighted', 'analysis'));
  assert.deepEqual(analysis.degree, [2, 4, 0]);
  assert.deepEqual(analysis.components, [[0, 1], [2]]);
  assert.deepEqual(analysis.isolatedVertices, [2]);
  assert.equal(analysis.selfLoops, 1); assert.equal(analysis.parallelEdges, 1); assert.equal(analysis.cyclic, true);
  assert.equal(graphWorkbench(edges, 3, 'undirected', 'weighted', 'edge-list'), '3 3\n0 1 -2\n0 1 7\n1 1 4\n');
});

test('directed graph cycles and topology account for direction and parallel edges', () => {
  const dag = JSON.parse(graphWorkbench('[[0,1],[0,1],[1,2]]', 4, 'directed', 'unweighted', 'analysis'));
  assert.equal(dag.cyclic, false);
  assert.deepEqual(dag.topologicalOrder, [0, 3, 1, 2]);
  assert.deepEqual(dag.inDegree, [0, 2, 1, 0]);
  const cycle = JSON.parse(graphWorkbench('[[0,1],[1,0]]', 3, 'directed', 'unweighted', 'analysis'));
  assert.equal(cycle.cyclic, true); assert.equal(cycle.topologicalOrder, null);
  assert.throws(() => graphWorkbench('[[0,4]]', 4, 'directed', 'unweighted', 'analysis'), /To vertex/);
  assert.throws(() => graphWorkbench('[[0,1,1.5]]', 4, 'directed', 'weighted', 'analysis'), /Weight/);
  assert.throws(() => graphWorkbench('[[0,1]]', 4, 'unknown', 'weighted', 'analysis'), /settings/);
});

test('CSV and TSV round-trip exact quoted string cells, CRLF, embedded newlines and empty fields', () => {
  const rows = [['name', 'note'], ['Ada', 'comma, tab\t and "quote"\r\nnext'], ['', ' tail ']];
  for (const delimiter of [',', '\t']) {
    const table = convertTable(JSON.stringify(rows), 'from-json', delimiter, 'rows');
    assert.deepEqual(JSON.parse(convertTable(table, 'to-json', delimiter, 'rows')), rows);
  }
  assert.deepEqual(JSON.parse(convertTable('a,b\r\n1,2\r\n', 'to-json', ',', 'rows')), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(JSON.parse(convertTable('', 'to-json', ',', 'rows')), []);
  assert.deepEqual(JSON.parse(convertTable('""', 'to-json', ',', 'rows')), [['']]);
  assert.deepEqual(JSON.parse(convertTable('\n', 'to-json', ',', 'rows')), [['']]);
});

test('header object conversion preserves prototype-like own keys without coercing cell strings', () => {
  const objects = convertTable('__proto__,score\nown,0042', 'to-json', ',', 'objects');
  const parsed = JSON.parse(objects);
  assert.equal(Object.hasOwn(parsed[0], '__proto__'), true);
  assert.equal(parsed[0].__proto__, 'own');
  assert.equal(parsed[0].score, '0042');
  assert.equal(convertTable(objects, 'from-json', ',', 'objects'), '__proto__,score\r\nown,0042');
  assert.throws(() => convertTable('a,a\n1,2', 'to-json', ',', 'objects'), /unique/);
  assert.throws(() => convertTable('[{"a":1}]', 'from-json', ',', 'objects'), /string values/);
  assert.throws(() => convertTable('[{"a":"1"},{"b":"2"}]', 'from-json', ',', 'objects'), /same own keys/);
});

test('malformed or oversized tables fail explicitly without accepting partial data', () => {
  for (const text of ['"a"oops,b', 'a"b,c', '"unclosed']) assert.throws(() => convertTable(text, 'to-json', ',', 'rows'), /quot/);
  assert.throws(() => convertTable('a,b\n1', 'to-json', ',', 'rows'), /same number/);
  assert.throws(() => convertTable(Array(201).fill('x').join('\n'), 'to-json', ',', 'rows'), /200 rows/);
  assert.throws(() => convertTable(Array(65).fill('x').join(','), 'to-json', ',', 'rows'), /64 columns/);
  assert.throws(() => convertTable('x'.repeat(32001), 'to-json', ',', 'rows'), /32,000/);
});

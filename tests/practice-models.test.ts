import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { algorithmTrace, generateInput, nativeLiteral, parseSample, recommendPattern, type GeneratorOptions } from '../src/practice-models.ts';

const options: GeneratorOptions = { kind: 'array', seed: 42, count: 20, columns: 4, edges: 10, min: -10, max: 10 };
test('seeded inputs reproduce bounded arrays, sorted values, duplicate-heavy values, matrices and simple graphs', () => {
  for (const kind of ['array', 'sorted', 'duplicates', 'matrix', 'string', 'graph'] as const) {
    const settings = { ...options, kind };
    assert.equal(generateInput(settings), generateInput(settings));
    assert.notEqual(generateInput(settings), generateInput({ ...settings, seed: 43 }));
  }
  const sorted = generateInput({ ...options, kind: 'sorted' }).trim().split('\n')[1].split(' ').map(Number);
  assert.deepEqual(sorted, [...sorted].sort((a, b) => a - b));
  assert.ok(new Set(generateInput({ ...options, kind: 'duplicates' }).trim().split('\n')[1].split(' ')).size <= 3);
  const graph = generateInput({ ...options, kind: 'graph' }).trim().split('\n').slice(1);
  assert.equal(graph.length, 10);
  assert.equal(new Set(graph).size, graph.length);
  assert.ok(graph.every(edge => { const [a, b] = edge.split(' ').map(Number); return a < b && a >= 0 && b < options.count; }));
  for (const setting of [{ seed: -1 }, { count: 0 }, { min: 11, max: 10 }, { columns: 21, kind: 'matrix' as const }, { kind: 'graph' as const, count: 2, edges: 2 }]) {
    assert.throws(() => generateInput({ ...options, ...setting }), /must be an integer/);
  }
});
test('native expressions preserve nested JSON, prototype-shaped keys and escapes without evaluating input', () => {
  const text = '{"__proto__":{"polluted":true},"x":[null,true,false,-2,1.5,"quote\\"\\\\\\n"]}';
  const output = nativeLiteral(text, 'javascript');
  const actual = vm.runInNewContext(`JSON.stringify((${output}))`, {}, { timeout: 1000 });
  assert.deepEqual(JSON.parse(actual), JSON.parse(text));
  assert.equal(nativeLiteral('[true,null,"line\\nquote\\""]', 'python'), '[True, None, "line\\nquote\\""]');
  assert.equal(nativeLiteral('"$name\'\\\\file"', 'php'), "'$name\\'\\\\file'");
  assert.equal(nativeLiteral('"O\'Brien"', 'sql'), "'O''Brien'");
  assert.equal(nativeLiteral('[1,-2,3]', 'cpp'), 'std::vector<int>{1, -2, 3}');
  assert.equal(nativeLiteral('"\\u0000f"', 'c'), '"\\000f"');
  assert.equal(nativeLiteral('[true,null,3]', 'csharp'), 'new object?[] { true, null, 3 }');
  assert.throws(() => nativeLiteral('[null]', 'lua'), /lossless JSON null/);
  assert.throws(() => nativeLiteral('[]', 'c'), /empty C array/);
  assert.throws(() => nativeLiteral('{"x":1}', 'java'), /Objects are not converted/);
  assert.throws(() => nativeLiteral('"\\u00e9"', 'c'), /ASCII/);
  assert.throws(() => nativeLiteral('[1.5]', 'cpp'), /32-bit integers/);
  for (const text of ['9007199254740993', '1e9999', '['.repeat(14) + '0' + ']'.repeat(14)]) assert.throws(() => parseSample(text));
});
test('binary-search traces find the first duplicate or insertion point and refuse unsorted data', () => {
  for (const [values, target, index] of [[[1, 2, 2, 5], 2, 1], [[1, 2], 7, 2], [[], 0, 0]] as const) {
    assert.equal(algorithmTrace('lower-bound', JSON.stringify(values), target).at(-1)!.state.index, index);
  }
  assert.throws(() => algorithmTrace('lower-bound', '[2,1]', 1), /ascending/);
});
test('prefix and BFS trace snapshots remain independent and match known results including cycles and unreachable vertices', () => {
  const prefix = algorithmTrace('prefix', '[3,-5,7]', 0);
  assert.deepEqual(prefix[0].state.prefix, [0]);
  assert.deepEqual(prefix.at(-1)!.state.prefix, [0, 3, -2, 5]);
  const bfs = algorithmTrace('bfs', '[[1,2],[0,2],[0],[]]', 0);
  assert.deepEqual(bfs[0].state.distance, [0, -1, -1, -1]);
  assert.deepEqual(bfs.at(-1)!.state.distance, [0, 1, 1, -1]);
  assert.throws(() => algorithmTrace('bfs', '[[3],[]]', 0), /Neighbor/);
  assert.throws(() => algorithmTrace('bfs', '[[0]]', 1), /Source vertex/);
});
test('decision guide distinguishes assumptions and refuses unsupported shortest-path claims', () => {
  assert.equal(recommendPattern('pair', 'original').pattern, 'two-sum');
  assert.equal(recommendPattern('pair', 'sorted').pattern, 'two-pointers');
  assert.equal(recommendPattern('path', 'unit').pattern, 'bfs');
  assert.equal(recommendPattern('path', 'negative').pattern, '');
  assert.throws(() => recommendPattern('path', 'sorted'), /supported goal/);
});

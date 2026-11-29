import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import ts from 'typescript';
import { dsaCatalogue } from '../src/dsa-catalogue.ts';
import { dsaVariant } from '../src/dsa-variants.ts';
import { dsaRoadmap, dsaSimple } from '../src/dsa-roadmap.ts';
import { codePages } from '../src/dsa-code-pages.ts';

test('roadmap filters cover every shipped block without claiming unimplemented topics', () => {
  const topics = dsaRoadmap.flatMap(stage => stage.topics);
  for (const entry of dsaCatalogue) {
    assert.ok(topics.some(topic => topic.patterns.includes(entry.id)), entry.id);
    assert.ok(dsaSimple[entry.id]?.length > 40, `Missing explanation: ${entry.id}`);
  }
  for (const topic of topics) for (const id of topic.patterns) assert.ok(dsaCatalogue.some(entry => entry.id === id), id);
  assert.deepEqual(dsaRoadmap[0].topics.map(topic => topic.patterns), [['frequency', 'set'], ['set'], ['frequency'], ['two-sum'], []]);
  assert.deepEqual(dsaRoadmap.find(stage => stage.id === 'foundation-bridge')!.topics.map(topic => topic.section), [2, 42, 3, 4]);
  assert.equal(dsaRoadmap.find(stage => stage.id === 'recursive-search')!.topics.at(-1)!.section, 38);
});
test('code paging preserves all original bytes across wraps, blank lines and small viewports', () => {
  for (const source of ['', '\n\n\n', 'a'.repeat(1000), 'first\nsecond\n\nlast\n', ...dsaCatalogue.flatMap(entry => [entry.variants.javascript!.helper, entry.variants.csharp!.example])]) {
    for (const [columns, rows] of [[1, 1], [20, 3], [40, 12], [80, 20]]) {
      const ranges = codePages(source, columns, rows);
      assert.equal(ranges.map(([start, end]) => source.slice(start, end)).join(''), source);
      for (const [start, end] of ranges) assert.ok(end - start <= columns * rows);
    }
  }
  const wide = '\tname = "\u4e2d\u6587\u{1f642}";\n\t\treturn name;\n';
  const chunks = codePages(wide, 8, 2).map(([start, end]) => wide.slice(start, end));
  assert.equal(chunks.join(''), wide);
  assert.ok(chunks.every(chunk => !/[\ud800-\udbff]$/.test(chunk)));
});

function call(id: string, expression: string) {
  const helper = dsaVariant(id, 'javascript')!.helper;
  return JSON.parse(vm.runInNewContext(`${helper}\nJSON.stringify(${expression})`, {}, { timeout: 1000 }));
}
test('every JavaScript DSA example executes its actual advertised output', () => {
  for (const entry of dsaCatalogue) {
    const example = entry.variants.javascript;
    assert.ok(example, entry.id);
    const output: string[] = [];
    vm.runInNewContext(example.example, { console: { log: (value: unknown) => output.push(String(value)) } }, { timeout: 1000 });
    assert.equal(output.join('\n'), example.expected, entry.id);
  }
});
test('every TypeScript DSA example has strict semantic types, not only transpilation', () => {
  const file = 'cotg-dsa-fixtures.ts';
  const text = dsaCatalogue.map((entry, i) => `namespace Fixture${i} {\n${entry.variants.typescript!.example}\n}`).join('\n');
  const host = ts.createCompilerHost({});
  const source = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, onError, create) => name === file ? ts.createSourceFile(file, text, version, true) : source(name, version, onError, create);
  const program = ts.createProgram([file], { strict: true, noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }, host);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, { getCurrentDirectory: () => '', getCanonicalFileName: name => name, getNewLine: () => '\n' }));
});
test('container helpers return composable native containers and guard index hazards', () => {
  assert.equal(call('frequency', 'cotg_frequency([7,7,2]).get(7)'), 2);
  assert.equal(call('set', 'cotg_set([7,7,2]).has(7)'), true);
  assert.equal(call('stack', 'cotg_stack("([)]")'), false);
  assert.equal(call('stack', 'cotg_stack("abc")'), true);
  assert.deepEqual(call('queue', 'cotg_queue([])'), []);
  assert.deepEqual(call('heap', 'cotg_heap([0,-3,7,-3])'), [-3, -3, 0, 7]);
  assert.throws(() => call('fenwick', 'new CotgFenwick(3).add(-1, 4)'), /Invalid index/);
  assert.throws(() => call('fenwick', 'new CotgFenwick(3).sum(4)'), /Invalid endpoint/);
  assert.throws(() => call('dsu', 'new CotgDsu(3).find(3)'), /Invalid index/);
});
test('search, range and DP edge cases preserve their contracts', () => {
  assert.equal(call('lower-bound', 'cotg_lower_bound([], 4)'), 0);
  assert.equal(call('lower-bound', 'cotg_lower_bound([2,2,2], 3)'), 3);
  assert.deepEqual(call('two-sum', 'cotg_two_sum([3],6)'), [-1, -1]);
  assert.deepEqual(call('two-pointers', 'cotg_two_pointers([],6)'), [-1, -1]);
  assert.equal(call('window', 'cotg_window([-5,-2,-7],2)'), -7);
  assert.throws(() => call('window', 'cotg_window([1],0)'), /Require/);
  assert.throws(() => call('kadane', 'cotg_kadane([])'), /non-empty/);
  assert.equal(call('lis', 'cotg_lis([2,2,2])'), 1);
  assert.equal(call('knapsack', 'cotg_knapsack([2],4)'), false);
  assert.equal(call('knapsack', 'cotg_knapsack([],0)'), true);
  assert.deepEqual(call('prefix', 'cotg_prefix([])'), [0]);
  assert.deepEqual(call('monotonic', 'cotg_monotonic([2,2])'), [-1, -1]);
});
test('graph and string black boxes cover cycles, unreachable vertices and repeated prefixes', () => {
  assert.deepEqual(call('bfs', 'cotg_bfs([[0,1],[0],[]],0)'), [0, 1, -1]);
  assert.deepEqual(call('dfs', 'cotg_dfs([[1],[0],[]],0)'), [true, true, false]);
  assert.deepEqual(call('topological', 'cotg_topological([[1],[0]])'), []);
  assert.deepEqual(call('dijkstra', 'cotg_dijkstra([[0,0,-1],[-1,0,-1],[-1,-1,0]],0)'), [0, 0, -1]);
  assert.throws(() => call('dijkstra', 'cotg_dijkstra([[0,-2],[-1,0]],0)'), /weights/);
  assert.deepEqual(call('kmp', 'cotg_kmp("")'), []);
  assert.deepEqual(call('kmp', 'cotg_kmp("aaaa")'), [0, 1, 2, 3]);
  assert.equal(call('gcd', 'cotg_gcd(0,0)'), 0);
  assert.equal(call('power', 'cotg_power(2,0,1)'), 0);
  assert.deepEqual(call('sieve', 'cotg_sieve(1)'), []);
});
test('binary search, window and LIS agree with independent small-input oracles', () => {
  for (let seed = 0; seed < 35; seed++) {
    const values = Array.from({ length: seed % 8 + 1 }, (_, i) => (seed * 7 + i * 11) % 17 - 8);
    const sorted = [...values].sort((a, b) => a - b);
    const target = seed % 12 - 6;
    const first = sorted.findIndex(value => value >= target);
    assert.equal(call('lower-bound', `cotg_lower_bound(${JSON.stringify(sorted)},${target})`), first === -1 ? sorted.length : first);
    const k = seed % values.length + 1;
    const best = Math.max(...values.slice(0, values.length-k+1).map((_, i) => values.slice(i, i+k).reduce((a, b) => a+b, 0)));
    assert.equal(call('window', `cotg_window(${JSON.stringify(values)},${k})`), best);
    const dp = values.map(() => 1);
    for (let i = 0; i < values.length; i++) for (let j = 0; j < i; j++) if (values[j] < values[i]) dp[i] = Math.max(dp[i], dp[j]+1);
    assert.equal(call('lis', `cotg_lis(${JSON.stringify(values)})`), Math.max(...dp));
  }
});

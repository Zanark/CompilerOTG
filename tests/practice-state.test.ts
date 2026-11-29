import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalStore } from '../src/local-store.ts';
import { createDsaCollection, DSA_COLLECTION_KEY, parseDsaCollection, parseSnippets, serializeSnippets } from '../src/practice-state.ts';

function storage() {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  } });
  return values;
}
test('snippet shelf preserves exact Unicode fragments and rejects duplicates, unsupported languages and oversized input', () => {
  const snippet = { id: 'my-snippet', name: 'Useful loop', language: 'python' as const, source: 'print("\\u263a")\n\n' };
  assert.deepEqual(parseSnippets(serializeSnippets([snippet])), [snippet]);
  assert.throws(() => parseSnippets(serializeSnippets([snippet, snippet])), /duplicate snippet/);
  for (const change of [{ source: ' ' }, { name: '' }, { language: 'ruby' }, { source: 'x'.repeat(16001) }]) {
    assert.throws(() => parseSnippets(JSON.stringify({ version: 1, snippets: [{ ...snippet, ...change }] })));
  }
});
test('guarded local stores never overwrite malformed data or claim a failed quota save', () => {
  const values = storage(), warnings: string[] = [];
  values.set('example', 'malformed');
  const store = createLocalStore<number[]>('example', 'Example', [], JSON.parse, JSON.stringify, message => warnings.push(message));
  assert.equal(store.set([1]), false);
  assert.equal(values.get('example'), 'malformed');
  assert.ok(warnings.some(message => message.includes('protected')));
  assert.equal(store.reset(), true);
  assert.equal(store.set([1]), true);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem: () => { throw new Error('Quota exhausted'); } } });
  assert.equal(store.set([2]), false);
  assert.deepEqual(store.value, [1]);
  assert.ok(warnings.some(message => message.includes('Quota exhausted')));
});
test('DSA pins and bounded recents survive reload, do not duplicate IDs and preserve unreadable saves until reset', () => {
  const values = storage(), warnings: string[] = [];
  const collection = createDsaCollection(message => warnings.push(message));
  collection.toggle('bfs');
  for (const id of ['frequency', 'set', 'stack', 'queue', 'heap', 'lower-bound', 'prefix', 'window', 'two-pointers', 'two-sum', 'kadane', 'lis', 'knapsack']) collection.visit(id);
  collection.visit('bfs'); collection.visit('bfs');
  const next = createDsaCollection(message => warnings.push(message));
  assert.equal(next.pinned('bfs'), true);
  assert.equal(next.value.recent.length, 12);
  assert.equal(next.value.recent[0], 'bfs');
  next.toggle('bfs'); assert.equal(next.pinned('bfs'), false);
  values.set(DSA_COLLECTION_KEY, '{"version":999}');
  const broken = createDsaCollection(message => warnings.push(message));
  assert.equal(broken.toggle('bfs'), false);
  assert.equal(values.get(DSA_COLLECTION_KEY), '{"version":999}');
  assert.equal(broken.reset(), true);
  assert.equal(broken.toggle('bfs'), true);
  assert.throws(() => parseDsaCollection('{"version":1,"favorites":["unknown"],"recent":[]}'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newWorkspace } from '../src/workspace.ts';
import {
  defaultEditorPreferences, parseEditorPreferences, parseSourceDocument,
  parseCheckpoints, serializeCheckpoints, type Checkpoint,
} from '../src/workbench-state.ts';

test('editor view settings validate bounds and reject malformed stored options', () => {
  for (const fontSize of [11, 14, 24]) {
    const preferences = { ...defaultEditorPreferences, fontSize, wordWrap: true, minimap: true, whitespace: true, lineNumbers: 'relative' };
    assert.deepEqual(parseEditorPreferences(JSON.stringify(preferences)), preferences);
  }
  for (const change of [{ fontSize: 10 }, { fontSize: 25 }, { fontSize: 14.5 }, { fontSize: '18' },
    { wordWrap: 'on' }, { consoleWordWrap: 'off' }, { debuggerWordWrap: null },
    { minimap: null }, { whitespace: 1 }, { lineNumbers: 'other' }, { version: 2 }]) {
    assert.throws(() => parseEditorPreferences(JSON.stringify({ ...defaultEditorPreferences, ...change })), /Invalid editor settings/);
  }
});

test('legacy editor settings retain their values and existing console/debugger wrapping', () => {
  const { consoleWordWrap, debuggerWordWrap, ...legacy } = defaultEditorPreferences;
  assert.deepEqual(parseEditorPreferences(JSON.stringify({ ...legacy, wordWrap: true })), {
    ...defaultEditorPreferences, wordWrap: true,
  });
  assert.deepEqual(parseEditorPreferences(JSON.stringify({
    ...legacy, consoleWordWrap: false, debuggerWordWrap: false,
  })), { ...defaultEditorPreferences, consoleWordWrap: false, debuggerWordWrap: false });
});

test('source imports map all supported extensions and preserve names and exact text', () => {
  for (const [extension, language] of [['js', 'javascript'], ['ts', 'typescript'], ['py', 'python'],
    ['c', 'c'], ['cpp', 'cpp'], ['cs', 'csharp'], ['java', 'java'], ['php', 'php'], ['lua', 'lua'], ['sql', 'sql']]) {
    assert.deepEqual(parseSourceDocument(`my.example.${extension.toUpperCase()}`, '  original\r\n'),
      { name: 'my.example', language, source: '  original\r\n' });
  }
  assert.equal(parseSourceDocument('empty.js', '').source, '');
  for (const name of ['program.txt', 'project.json', '.js', 'CON.js', '../bad.js', 'bad?.py']) {
    assert.throws(() => parseSourceDocument(name, 'code'));
  }
  assert.throws(() => parseSourceDocument('binary.py', 'a\0b'), /binary/);
  assert.throws(() => parseSourceDocument('large.js', 'x'.repeat(128_001)), /limit/);
});

const checkpoint = (id = 'one'): Checkpoint => ({
  id, label: 'Before changes', createdAt: '2026-11-29T00:00:00.000Z', project: newWorkspace(),
});
test('checkpoint roundtrip preserves full projects and isolates restored mutable state', () => {
  const saved = checkpoint();
  saved.project.documents.javascript = { source: 'var x = 1;\nx++;', stdin: 'input\n', breakpoints: [2] };
  saved.project.primaryClosed = true;
  saved.project.tabs = [{ id: 'other', name: 'second', active: 'python', documents: newWorkspace().documents }];
  saved.project.activeTab = 'other';
  const restored = parseCheckpoints(serializeCheckpoints([saved]))[0];
  assert.deepEqual(restored, saved);
  restored.project.documents.javascript.source = 'changed';
  assert.equal(saved.project.documents.javascript.source, 'var x = 1;\nx++;');
});

test('checkpoints reject duplicate identities, bad projects, versions and byte/count overflow', () => {
  assert.throws(() => serializeCheckpoints([checkpoint(), checkpoint()]), /Invalid checkpoint/);
  assert.throws(() => serializeCheckpoints(Array.from({ length: 7 }, (_, index) => checkpoint(`id-${index}`))), /six/);
  for (const patch of [{ label: '' }, { label: 'x'.repeat(61) }, { createdAt: 'not-a-date' },
    { id: '../bad' }, { project: { version: 9 } }]) {
    assert.throws(() => parseCheckpoints(JSON.stringify({ version: 1, entries: [{ ...checkpoint(), ...patch }] })));
  }
  assert.throws(() => parseCheckpoints('{"version":2,"entries":[]}'), /Invalid checkpoint/);
  const large = checkpoint();
  large.project.documents.javascript.source = '\u6f22'.repeat(128_000);
  assert.throws(() => serializeCheckpoints(Array.from({ length: 6 }, (_, index) => ({ ...large, id: `id-${index}` }))), /2 MB/);
});

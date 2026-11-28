import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newWorkspace, parseWorkspace, MAX_SOURCE } from '../src/workspace.ts';

test('portable project preserves independent source/input/theme and active language', () => {
  const project = newWorkspace();
  project.active = 'python';
  project.theme = 'light';
  project.documents.python = { source: 'print(input())', stdin: 'hello\n' };
  assert.deepEqual(parseWorkspace(JSON.stringify(project)), project);
});
test('malformed, incomplete and oversized imports reject before replacement', () => {
  assert.throws(() => parseWorkspace('{'));
  const project = newWorkspace();
  assert.throws(() => parseWorkspace(JSON.stringify({ ...project, version: 99 })));
  assert.throws(() => parseWorkspace(JSON.stringify({ ...project, documents: { java: project.documents.java } })));
  project.documents.java.source = 'x'.repeat(MAX_SOURCE + 1);
  assert.throws(() => parseWorkspace(JSON.stringify(project)));
});
test('import sanitizes unknown fields and does not inherit prototype documents', () => {
  const project = newWorkspace();
  const parsed = parseWorkspace(JSON.stringify({ ...project, __proto__: { danger: true }, unwanted: 12 }));
  assert.equal('unwanted' in parsed, false);
  assert.equal('danger' in parsed, false);
});
test('breakpoints round-trip without requiring them in older projects; invalid metadata rejects', () => {
  const project = newWorkspace();
  project.documents.javascript.breakpoints = [3, 1];
  const restored = parseWorkspace(JSON.stringify(project));
  assert.deepEqual(restored.documents.javascript.breakpoints, [1, 3]);
  for (const points of [[0], [1, 1], [999999], ['2'], null]) {
    const invalid = { ...project, documents: { ...project.documents, javascript: { ...project.documents.javascript, breakpoints: points } } };
    assert.throws(() => parseWorkspace(JSON.stringify(invalid)), /breakpoints/);
  }
  delete project.documents.javascript.breakpoints;
  assert.deepEqual(parseWorkspace(JSON.stringify(project)), project);
});
test('code themes persist independently; old projects follow the website and invalid themes reject', () => {
  const project = newWorkspace();
  project.editorTheme = 'plum';
  project.theme = 'light';
  const restored = parseWorkspace(JSON.stringify(project));
  assert.equal(restored.editorTheme, 'plum');
  assert.equal(restored.theme, 'light');
  delete project.editorTheme;
  assert.equal(parseWorkspace(JSON.stringify(project)).editorTheme, 'auto');
  assert.throws(() => parseWorkspace(JSON.stringify({ ...project, editorTheme: 'untrusted' })));
});

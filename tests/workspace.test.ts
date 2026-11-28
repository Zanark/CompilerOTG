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
  for (const editorTheme of ['dark-academia', 'light-academia'] as const) {
    project.editorTheme = editorTheme;
    assert.equal(parseWorkspace(JSON.stringify(project)).editorTheme, editorTheme);
  }
  delete project.editorTheme;
  assert.equal(parseWorkspace(JSON.stringify(project)).editorTheme, 'auto');
  assert.throws(() => parseWorkspace(JSON.stringify({ ...project, editorTheme: 'untrusted' })));
});
test('pre-expansion projects gain only missing new language samples without losing edits', () => {
  const project = newWorkspace();
  project.active = 'python';
  project.documents.python = { source: 'print("keep me")', stdin: 'saved\n' };
  const legacy = JSON.parse(JSON.stringify(project));
  for (const language of ['php', 'lua', 'sql']) delete legacy.documents[language];
  assert.deepEqual(parseWorkspace(JSON.stringify(legacy)), project);
  legacy.documents.lua = null;
  assert.throws(() => parseWorkspace(JSON.stringify(legacy)), /Lua document/);
  delete legacy.documents.lua;
  legacy.active = 'lua';
  assert.throws(() => parseWorkspace(JSON.stringify(legacy)), /Lua document/);
});
test('removed Paper variants migrate to Default without losing saved documents or mode', () => {
  const project = newWorkspace();
  project.documents.python = { source: 'print("keep me")', stdin: 'saved\n', breakpoints: [1] };
  for (const editorTheme of ['paper', 'paper-dark']) {
    for (const theme of ['dark', 'light'] as const) {
      const restored = parseWorkspace(JSON.stringify({ ...project, editorTheme, theme }));
      assert.deepEqual(restored, { ...project, editorTheme: 'auto', theme });
    }
  }
});
test('new language documents retain source and input across export/import', () => {
  const project = newWorkspace();
  project.active = 'lua';
  project.documents.lua = { source: 'print(io.read("*l"))', stdin: 'caf\u00e9\n' };
  project.documents.php.source = '<?php echo "saved";';
  project.documents.sql.source = 'SELECT 42;';
  assert.deepEqual(parseWorkspace(JSON.stringify(project)), project);
});

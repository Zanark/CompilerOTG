import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newWorkspace, parseWorkspace, serializeWorkspace, tabFilename, MAX_SOURCE } from '../src/workspace.ts';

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
test('retired night/fire variants migrate to light Campfire without changing saved programs', () => {
  const project = newWorkspace();
  project.documents.csharp = { source: 'int count = 6;', stdin: 'saved\n', breakpoints: [1] };
  for (const editorTheme of ['campfire', 'midnight-light']) {
    const restored = parseWorkspace(JSON.stringify({ ...project, editorTheme }));
    assert.deepEqual(restored.documents, project.documents);
    assert.equal(restored.editorTheme, 'campfire-light');
    assert.equal(restored.theme, project.theme);
  }
});
test('independent tabs round-trip same-language programs, selection, input and breakpoints', () => {
  const project = newWorkspace();
  project.tabs = [
    { id: 'tab-2', active: 'javascript', documents: newWorkspace().documents },
    { id: 'tab-3', active: 'python', documents: newWorkspace().documents },
  ];
  project.documents.javascript.source = 'console.log("first");';
  project.tabs[0].documents.javascript = { source: 'console.log("second");', stdin: 'second\n', breakpoints: [1] };
  project.tabs[1].documents.python = { source: 'print(input())', stdin: 'third\n' };
  project.activeTab = 'tab-3';
  assert.deepEqual(parseWorkspace(serializeWorkspace(project)), project);
  assert.equal(newWorkspace().tabs, undefined);
});
test('malformed tabs and oversized multi-tab exports fail rather than losing existing documents', () => {
  const project = newWorkspace();
  const tab = { id: 'second', active: 'javascript', documents: newWorkspace().documents };
  for (const extra of [
    { tabs: {} }, { tabs: [null] }, { tabs: [{ ...tab, id: 'primary' }] },
    { tabs: [tab, tab] }, { tabs: [{ ...tab, active: 'untrusted' }] },
    { tabs: [{ ...tab, documents: {} }] }, { tabs: [tab], activeTab: 'missing' },
    { activeTab: 'second' }, { tabs: [{ ...tab, documents: { ...tab.documents, javascript: { source: '', stdin: '', breakpoints: [1, 1] } } }] },
  ]) assert.throws(() => parseWorkspace(JSON.stringify({ ...project, ...extra })));
  project.tabs = Array.from({ length: 20 }, (_, index) => {
    const documents = newWorkspace().documents;
    documents.python.source = '\u00e9'.repeat(MAX_SOURCE);
    return { id: `tab-${index}`, active: 'python', documents } as const;
  });
  assert.throws(() => serializeWorkspace(project), /2 MB/);
});
test('named tabs and closed original or empty workspaces round-trip without reviving closed programs', () => {
  const project = newWorkspace();
  project.name = 'first';
  project.tabs = [{ id: 'second', name: 'solution', active: 'python', documents: newWorkspace().documents }];
  project.activeTab = 'second';
  assert.deepEqual(parseWorkspace(serializeWorkspace(project)), project);
  project.primaryClosed = true;
  delete project.name;
  assert.deepEqual(parseWorkspace(serializeWorkspace(project)), project);
  delete project.activeTab;
  assert.throws(() => parseWorkspace(serializeWorkspace(project)), /Active code tab/);
  project.tabs = [];
  assert.deepEqual(parseWorkspace(serializeWorkspace(project)), project);
  assert.throws(() => parseWorkspace(JSON.stringify({ ...project, primaryClosed: 'yes' })), /original tab/);
});
test('unsafe tab names reject whole imports instead of becoming download paths', () => {
  const project = newWorkspace();
  for (const name of ['', ' ', '.', '..', '../program', 'a\\b', 'CON', 'nul.txt', 'LPT1', 'a:', 'a?', 'a*', 'a\u0000b', 'x'.repeat(81), 12, null]) {
    assert.throws(() => parseWorkspace(JSON.stringify({ ...project, name })), /name|filename/);
    assert.throws(() => parseWorkspace(JSON.stringify({
      ...project, tabs: [{ id: 'second', name, active: 'javascript', documents: project.documents }],
    })), /name|filename/);
  }
});
test('named source downloads follow language extensions without changing the saved tab identity', () => {
  const project = newWorkspace();
  assert.equal(tabFilename(project), 'main.js');
  project.name = 'caf\u00e9 solution';
  assert.equal(tabFilename(project), 'caf\u00e9 solution.js');
  project.active = 'python';
  assert.equal(tabFilename(project), 'caf\u00e9 solution.py');
  project.active = 'csharp';
  assert.equal(tabFilename(project), 'caf\u00e9 solution.cs');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editorThemes, pairedTheme, resolveTheme, themeMode } from '../src/editor-themes.ts';

test('every theme variant switches to its own light/dark counterpart and back', () => {
  for (const [id] of editorThemes) {
    if (id === 'auto') continue;
    const originalMode = themeMode(id);
    const oppositeMode = originalMode === 'dark' ? 'light' : 'dark';
    const opposite = pairedTheme(id, oppositeMode);
    assert.notEqual(opposite, id);
    assert.equal(themeMode(resolveTheme(opposite, oppositeMode)), oppositeMode);
    assert.equal(pairedTheme(opposite, originalMode), id);
  }
  assert.equal(pairedTheme('deepseafoam', 'light'), 'harbor-daylight');
  assert.equal(pairedTheme('harbor-daylight', 'dark'), 'deepseafoam');
  assert.equal(pairedTheme('midnight', 'light'), 'campfire-light');
  assert.equal(pairedTheme('campfire-light', 'dark'), 'midnight');
  assert.equal(pairedTheme('auto', 'light'), 'auto');
  assert.equal(resolveTheme('auto', 'light'), 'harbor-daylight');
  assert.equal(resolveTheme('auto', 'dark'), 'deepseafoam');
});

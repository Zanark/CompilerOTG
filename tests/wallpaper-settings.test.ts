import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultWallpaper, parseWallpaper, resolveWallpaper, wallpaperUrl } from '../src/wallpaper-settings.ts';

test('wallpapers follow website colors by default without coupling editor-only palettes', () => {
  const settings = defaultWallpaper();
  assert.equal(resolveWallpaper(settings.choice, 'dark', 'paper'), 'deepseafoam');
  assert.equal(resolveWallpaper(settings.choice, 'light', 'plum'), 'harbor-daylight');
  assert.equal(resolveWallpaper('editor', 'light', 'plum'), 'plum');
  assert.equal(resolveWallpaper('editor', 'light', 'dark-academia'), 'dark-academia');
  assert.equal(resolveWallpaper('editor', 'dark', 'light-academia'), 'light-academia');
  assert.equal(resolveWallpaper('editor', 'light', 'auto'), 'harbor-daylight');
  assert.equal(resolveWallpaper('midnight', 'light', 'paper'), 'midnight');
  assert.equal(resolveWallpaper('none', 'dark', 'auto'), 'none');
});
test('wallpaper preferences preserve brightness endpoints and custom sources, not unknown fields', () => {
  for (const brightness of [0, 100]) {
    const settings = { version: 1, choice: 'custom', brightness, custom: { type: 'url', url: 'https://example.com/image.jpg' } };
    assert.deepEqual(parseWallpaper(JSON.stringify({ ...settings, unwanted: '<img>' })), settings);
  }
  const file = { version: 1, choice: 'custom', brightness: 45, custom: { type: 'file' } };
  assert.deepEqual(parseWallpaper(JSON.stringify(file)), file);
});
test('malformed wallpaper preferences reject instead of overwriting existing saves', () => {
  for (const value of [
    null, [], {}, { ...defaultWallpaper(), version: 2 },
    { ...defaultWallpaper(), choice: 'unknown' }, { ...defaultWallpaper(), brightness: '45' },
    { ...defaultWallpaper(), brightness: 100.1 }, { ...defaultWallpaper(), brightness: -1 },
    { ...defaultWallpaper(), choice: 'custom' }, { ...defaultWallpaper(), custom: { type: 'broken' } },
    { ...defaultWallpaper(), custom: { type: 'url', url: 'http://example.com/photo.jpg' } },
  ]) assert.throws(() => parseWallpaper(JSON.stringify(value)));
  assert.throws(() => parseWallpaper('{'));
});
test('custom image links require HTTPS and reject credentials, executable schemes and oversized input', () => {
  assert.equal(wallpaperUrl('  https://example.com/my photo.webp  '), 'https://example.com/my%20photo.webp');
  for (const url of [
    'https://user:password@example.com/image.png', 'http://example.com/photo.png',
    'javascript:alert(1)', 'data:image/png;base64,abc', 'blob:https://example.com/id',
    'file:///image.png', '/relative/image.png', 'not a link', `https://example.com/${'x'.repeat(4096)}`,
  ]) assert.throws(() => wallpaperUrl(url));
});

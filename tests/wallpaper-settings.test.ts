import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWallpaperDefaults, defaultWallpaper, parseWallpaper, resolveWallpaper, wallpaperUrl } from '../src/wallpaper-settings.ts';

test('default wallpapers follow the unified palette while explicit backgrounds stay independent', () => {
  const settings = defaultWallpaper();
  assert.equal(resolveWallpaper(settings.choice, 'dark', 'deepseafoam'), 'deepseafoam');
  assert.equal(resolveWallpaper(settings.choice, 'light', 'plum'), 'plum');
  assert.equal(resolveWallpaper('editor', 'light', 'plum'), 'plum');
  assert.equal(resolveWallpaper('editor', 'light', 'dark-academia'), 'dark-academia');
  assert.equal(resolveWallpaper('editor', 'dark', 'light-academia'), 'light-academia');
  assert.equal(resolveWallpaper('editor', 'light', 'auto'), 'harbor-daylight');
  assert.equal(resolveWallpaper('midnight', 'light', 'harbor-daylight'), 'midnight');
  assert.equal(resolveWallpaper('none', 'dark', 'auto'), 'none');
  assert.equal(resolveWallpaper('website', 'dark', 'midnight'), 'midnight');
  assert.equal(resolveWallpaper('website', 'light', 'plum-light'), 'sakura');
  assert.equal(resolveWallpaper('website', 'light', 'campfire-light'), 'campfire');
});
test('removed Paper wallpaper follows the active theme without discarding brightness or custom metadata', () => {
  const saved = { version: 1, choice: 'paper', brightness: 23, custom: { type: 'file' } };
  assert.deepEqual(parseWallpaper(JSON.stringify(saved)), { ...saved, choice: 'website' });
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
test('glass transparency preserves legacy defaults, validates percentages and round-trips endpoints', () => {
  assert.deepEqual(parseWallpaper(JSON.stringify(defaultWallpaper())), defaultWallpaper());
  for (const glassTransparency of [0, 38, 100]) {
    const saved = { ...defaultWallpaper(), glassTransparency };
    assert.deepEqual(parseWallpaper(JSON.stringify(saved)), saved);
  }
  for (const glassTransparency of [-1, 101, 12.5, '50', null]) {
    assert.throws(() => parseWallpaper(JSON.stringify({ ...defaultWallpaper(), glassTransparency })), /glass transparency/);
  }
});
test('text brightness keeps unchanged legacy defaults and validates its independent gain', () => {
  assert.deepEqual(parseWallpaper(JSON.stringify(defaultWallpaper())), defaultWallpaper());
  for (const textBrightness of [0, 25, 100, 150, 200]) {
    const saved = { ...defaultWallpaper(), glassTransparency: 65, textBrightness };
    assert.deepEqual(parseWallpaper(JSON.stringify(saved)), saved);
  }
  for (const textBrightness of [-1, 201, 1.5, '25', null]) {
    assert.throws(() => parseWallpaper(JSON.stringify({ ...defaultWallpaper(), textBrightness })), /text brightness/);
  }
});
test('only Default uses screenshot defaults, while individual overrides and legacy saves remain explicit', () => {
  const defaults = defaultWallpaper();
  assert.equal(defaults.brightness, 80);
  assert.equal(defaults.glassTransparency, 98);
  assert.equal(defaults.textBrightness, 43);
  const sakura = defaultWallpaper('plum-light');
  assert.equal(sakura.brightness, 57);
  assert.equal(sakura.glassTransparency, 77);
  assert.equal(sakura.textBrightness, 200);
  for (const theme of ['deepseafoam', 'harbor-daylight', 'aurora', 'glacier'] as const) {
    const named = applyWallpaperDefaults(defaults, theme);
    assert.equal(named.brightness, 45);
    assert.equal(named.glassTransparency, undefined);
    assert.equal(named.textBrightness, undefined);
    assert.deepEqual(applyWallpaperDefaults(parseWallpaper(JSON.stringify(named)), 'auto'), defaults);
  }
  const overridden = { ...defaults, textBrightness: 200, themeDefaults: ['brightness', 'glassTransparency'] as const };
  const named = applyWallpaperDefaults({ ...overridden, themeDefaults: [...overridden.themeDefaults] }, 'deepseafoam');
  assert.equal(named.textBrightness, 200);
  assert.equal(named.brightness, 45);
  assert.equal(named.glassTransparency, undefined);
  const legacy = { version: 1 as const, choice: 'website' as const, brightness: 17, textBrightness: 100 };
  assert.deepEqual(applyWallpaperDefaults(parseWallpaper(JSON.stringify(legacy)), 'auto'), legacy);
  assert.equal(parseWallpaper(JSON.stringify({ ...legacy, choice: 'editor' })).choice, 'website');
  for (const themeDefaults of [null, true, ['unknown'], ['brightness', 'brightness']]) {
    assert.throws(() => parseWallpaper(JSON.stringify({ ...legacy, themeDefaults })), /appearance defaults/);
  }
});
test('custom image links require HTTPS and reject credentials, executable schemes and oversized input', () => {
  assert.equal(wallpaperUrl('  https://example.com/my photo.webp  '), 'https://example.com/my%20photo.webp');
  for (const url of [
    'https://user:password@example.com/image.png', 'http://example.com/photo.png',
    'javascript:alert(1)', 'data:image/png;base64,abc', 'blob:https://example.com/id',
    'file:///image.png', '/relative/image.png', 'not a link', `https://example.com/${'x'.repeat(4096)}`,
  ]) assert.throws(() => wallpaperUrl(url));
});

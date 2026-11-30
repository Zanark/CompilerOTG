import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWallpaperDefaults, defaultWallpaper, parseWallpaper, resolveWallpaper, selectWallpaperTheme, wallpaperUrl } from '../src/wallpaper-settings.ts';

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
test('supplied defaults stay scoped to their exact named selector and preserve overrides', () => {
  const defaults = defaultWallpaper();
  assert.equal(defaults.brightness, 80);
  assert.equal(defaults.glassTransparency, 98);
  assert.equal(defaults.textBrightness, 43);
  const sakura = defaultWallpaper('plum-light');
  assert.equal(sakura.brightness, 57);
  assert.equal(sakura.glassTransparency, 77);
  assert.equal(sakura.textBrightness, 200);
  const academia = defaultWallpaper('light-academia');
  assert.equal(academia.brightness, 68);
  assert.equal(academia.glassTransparency, 100);
  assert.equal(academia.textBrightness, 200);
  for (const [theme, triple] of [
    ['deepseafoam', [100, 75, 44]], ['plum', [100, 100, 8]], ['glacier', [88, 100, 59]],
  ] as const) {
    const named = defaultWallpaper(theme);
    assert.deepEqual([named.brightness, named.glassTransparency, named.textBrightness], triple);
    assert.deepEqual(applyWallpaperDefaults(parseWallpaper(JSON.stringify(named)), 'auto'), {
      ...defaults, appearanceTheme: theme,
    });
  }
  for (const theme of ['harbor-daylight', 'aurora', 'midnight', 'dark-academia'] as const) {
    const named = applyWallpaperDefaults(defaults, theme);
    assert.equal(named.brightness, 45);
    assert.equal(named.glassTransparency, undefined);
    assert.equal(named.textBrightness, undefined);
    assert.deepEqual(applyWallpaperDefaults(parseWallpaper(JSON.stringify(named)), 'auto'), defaults);
  }
  const overridden = { ...defaults, textBrightness: 200, themeDefaults: ['brightness', 'glassTransparency'] as const };
  const named = applyWallpaperDefaults({ ...overridden, themeDefaults: [...overridden.themeDefaults] }, 'deepseafoam');
  assert.equal(named.textBrightness, 200);
  assert.equal(named.brightness, 100);
  assert.equal(named.glassTransparency, 75);
  const legacy = { version: 1 as const, choice: 'website' as const, brightness: 17, textBrightness: 100 };
  assert.deepEqual(applyWallpaperDefaults(parseWallpaper(JSON.stringify(legacy)), 'auto'), legacy);
  assert.equal(parseWallpaper(JSON.stringify({ ...legacy, choice: 'editor' })).choice, 'website');
  for (const themeDefaults of [null, true, ['unknown'], ['brightness', 'brightness']]) {
    assert.throws(() => parseWallpaper(JSON.stringify({ ...legacy, themeDefaults })), /appearance defaults/);
  }
});
test('theme profiles retain separate overrides and default provenance across save and selection', () => {
  const custom = {
    ...defaultWallpaper(), brightness: 11, glassTransparency: 22, textBrightness: 33, themeDefaults: [],
  };
  const light = selectWallpaperTheme(custom, 'light-academia');
  assert.equal(light.brightness, 68);
  assert.equal(light.glassTransparency, 100);
  assert.equal(light.textBrightness, 200);
  const edited = { ...light, brightness: 69, themeDefaults: ['glassTransparency', 'textBrightness'] as const };
  const sakura = selectWallpaperTheme({ ...edited, themeDefaults: [...edited.themeDefaults] }, 'plum-light');
  assert.equal(sakura.brightness, 57);
  assert.equal(sakura.glassTransparency, 77);
  const restored = selectWallpaperTheme(parseWallpaper(JSON.stringify(sakura)), 'auto');
  assert.equal(restored.brightness, 11);
  assert.equal(restored.glassTransparency, 22);
  assert.equal(restored.textBrightness, 33);
  const returned = selectWallpaperTheme(restored, 'light-academia');
  assert.equal(returned.brightness, 69);
  assert.equal(returned.glassTransparency, 100);
  assert.equal(returned.textBrightness, 200);
  assert.deepEqual(returned.themeDefaults, ['glassTransparency', 'textBrightness']);
  assert.equal(custom.appearanceTheme, 'auto');
  assert.deepEqual(light.appearances?.auto?.themeDefaults, []);
});
test('legacy shared values migrate only to the active theme, not every later theme', () => {
  const legacy = parseWallpaper(JSON.stringify({
    version: 1, choice: 'website', brightness: 17, glassTransparency: 65, textBrightness: 100,
  }));
  const active = selectWallpaperTheme(legacy, 'dark-academia');
  assert.equal(active.brightness, 17);
  const light = selectWallpaperTheme(active, 'light-academia');
  assert.equal(light.brightness, 68);
  assert.equal(light.glassTransparency, 100);
  assert.equal(light.textBrightness, 200);
  const dark = selectWallpaperTheme(parseWallpaper(JSON.stringify(light)), 'dark-academia');
  assert.equal(dark.brightness, 17);
  assert.equal(dark.glassTransparency, 65);
  assert.equal(dark.textBrightness, 100);
});
test('invalid theme profiles are rejected without accepting unknown theme keys or malformed values', () => {
  for (const extra of [
    { appearanceTheme: 'unknown' }, { appearances: null }, { appearances: [] },
    { appearances: { unknown: { brightness: 45 } } }, { appearances: { plum: null } },
    { appearances: { plum: { brightness: 101 } } },
    { appearances: { plum: { brightness: 45, glassTransparency: -1 } } },
    { appearances: { plum: { brightness: 45, textBrightness: 201 } } },
    { appearances: { plum: { brightness: 45, themeDefaults: ['unknown'] } } },
  ]) assert.throws(() => parseWallpaper(JSON.stringify({ ...defaultWallpaper(), ...extra })));
});
test('custom image links require HTTPS and reject credentials, executable schemes and oversized input', () => {
  assert.equal(wallpaperUrl('  https://example.com/my photo.webp  '), 'https://example.com/my%20photo.webp');
  for (const url of [
    'https://user:password@example.com/image.png', 'http://example.com/photo.png',
    'javascript:alert(1)', 'data:image/png;base64,abc', 'blob:https://example.com/id',
    'file:///image.png', '/relative/image.png', 'not a link', `https://example.com/${'x'.repeat(4096)}`,
  ]) assert.throws(() => wallpaperUrl(url));
});

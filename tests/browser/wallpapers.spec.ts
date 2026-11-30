import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const KEY = 'cotg.wallpaper.v1';
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=', 'base64');
const customImage = readFileSync(new URL('../../public/brand/compilerotg-device.png', import.meta.url));

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Wallpaper settings', exact: true }).click();
  await expect(page.locator('#appearance-menu')).toBeVisible();
}
async function wallpaper(page: Page, id: string) {
  await expect(page.locator('#wallpaper')).toHaveAttribute('data-wallpaper', id);
  if (id !== 'none') await expect.poll(() => page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
}
async function setBrightness(page: Page, value: number) {
  await page.getByLabel('Brightness', { exact: true }).evaluate((input: HTMLInputElement, level) => {
    input.value = String(level);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}
const appearanceLabels = ['Brightness', 'Glass transparency', 'Text brightness'] as const;
async function checkAppearance(page: Page, values: readonly number[]) {
  for (const [index, label] of appearanceLabels.entries()) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(String(values[index]));
  }
}
async function setAppearance(page: Page, values: readonly number[]) {
  for (const [index, label] of appearanceLabels.entries()) {
    await page.getByLabel(label, { exact: true }).evaluate((input: HTMLInputElement, value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, values[index]);
  }
}

test('every theme owns its slider values across switching and reload; reset changes only the current profile', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  const themes = [
    ['auto', [80, 98, 43]], ['deepseafoam', [100, 75, 44]], ['harbor-daylight', [45, 52, 0]],
    ['midnight', [45, 50, 0]], ['campfire-light', [45, 52, 0]], ['plum', [100, 100, 8]],
    ['plum-light', [57, 77, 200]], ['dark-academia', [45, 50, 0]],
    ['light-academia', [68, 100, 200]], ['aurora', [45, 50, 0]], ['glacier', [88, 100, 59]],
  ] as const;
  for (const [index, [theme, defaults]] of themes.entries()) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(theme);
    await openSettings(page);
    await checkAppearance(page, defaults);
    await setAppearance(page, [10 + index, 30 + index, 70 + index]);
    await page.keyboard.press('Escape');
  }
  await page.reload();
  for (const [index, [theme]] of themes.entries()) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(theme);
    await openSettings(page);
    await checkAppearance(page, [10 + index, 30 + index, 70 + index]);
    await page.keyboard.press('Escape');
  }
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await wallpaper(page, 'light-academia');
  await openSettings(page);
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await wallpaper(page, 'light-academia');
  await checkAppearance(page, [68, 100, 200]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
  await openSettings(page);
  await checkAppearance(page, [17, 37, 77]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await page.reload();
  await wallpaper(page, 'light-academia');
  await openSettings(page);
  await checkAppearance(page, [68, 100, 200]);
});

test('legacy shared sliders migrate into the active theme only and invalid profiles remain protected', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('dark-academia');
  await wallpaper(page, 'dark-academia');
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
    version: 1, choice: 'website', brightness: 17, glassTransparency: 65, textBrightness: 100,
  })), KEY);
  await page.reload();
  await wallpaper(page, 'dark-academia');
  await openSettings(page);
  await checkAppearance(page, [17, 65, 100]);
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await wallpaper(page, 'light-academia');
  await openSettings(page);
  await checkAppearance(page, [68, 100, 200]);
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('dark-academia');
  await openSettings(page);
  await checkAppearance(page, [17, 65, 100]);
  const invalid = JSON.stringify({ version: 1, choice: 'website', brightness: 17, appearances: { plum: { brightness: 999 } } });
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, invalid]);
  await page.reload();
  await wallpaper(page, 'dark-academia');
  await expect(page.locator('#notice')).toContainText('have not been overwritten');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await wallpaper(page, 'light-academia');
  expect(await page.evaluate(key => localStorage.getItem(key), KEY)).toBe(invalid);
});

test('late image completion cannot replace a newly selected theme profile or its pending slider edits', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await wallpaper(page, 'light-academia');
  await openSettings(page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const url = 'https://profiles.example/held.png';
  await page.route(url, async route => { await gate; await route.fulfill({ contentType: 'image/png', body: pixel }); });
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill(url);
  const requested = page.waitForRequest(url);
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await requested;
  try {
    await setAppearance(page, [69, 99, 199]);
    await page.keyboard.press('Escape');
    await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
    await wallpaper(page, 'sakura');
  } finally { release(); }
  await page.waitForLoadState('networkidle');
  await openSettings(page);
  await checkAppearance(page, [57, 77, 200]);
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await wallpaper(page, 'light-academia');
  await page.reload();
  await wallpaper(page, 'light-academia');
  await openSettings(page);
  await checkAppearance(page, [69, 99, 199]);
});

test('Default stays distinct from named DeepSeaFoam and supplied Sakura; legacy Follow theme is migrated', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  const check = async (brightness: string, glass: string, text: string) => {
    await expect(page.getByLabel('Brightness', { exact: true })).toHaveValue(brightness);
    await expect(page.getByLabel('Glass transparency', { exact: true })).toHaveValue(glass);
    await expect(page.getByLabel('Text brightness', { exact: true })).toHaveValue(text);
  };
  await check('80', '98', '43');
  await expect(page.locator('#wallpaper-preset option[value="editor"]')).toHaveCount(0);
  await expect(page.getByLabel('Text brightness', { exact: true })).toHaveAttribute('max', '200');
  const waterSpansScene = () => page.locator('.theme-water').evaluate(element => {
    const water = element.querySelector('path')!.getBoundingClientRect();
    const scene = element.parentElement!.getBoundingClientRect();
    return Math.abs(water.left - scene.left) < 1 && Math.abs(water.right - scene.right) < 1;
  });
  expect(await waterSpansScene()).toBe(true);
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('deepseafoam');
  await openSettings(page);
  await check('100', '75', '44');
  await page.keyboard.press('Escape');
  await page.reload();
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await check('100', '75', '44');
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('auto');
  await openSettings(page);
  await check('80', '98', '43');
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await check('80', '98', '43');
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
  await wallpaper(page, 'sakura');
  await openSettings(page);
  await check('57', '77', '200');
  expect(await waterSpansScene()).toBe(true);
  await page.reload();
  await wallpaper(page, 'sakura');
  await openSettings(page);
  await check('57', '77', '200');
  const chrome = await page.locator('.brand-accent').evaluate(element => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.fillStyle = getComputedStyle(element).webkitTextFillColor;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  expect(chrome).toEqual([21, 59, 105]);
  for (const selector of ['.panel-heading h2', '#console', '#appearance-title', '#glass-hint', '#wallpaper-url']) {
    await expect(page.locator(selector).first()).toHaveCSS('-webkit-text-fill-color', 'rgb(21, 59, 105)');
  }
  await expect(page.locator('.panel-heading h2').first()).toHaveCSS('font-size', '18px');
  await expect(page.locator('.panel-heading h2').first()).toHaveCSS('font-family', /Consolas/);
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
    version: 1, choice: 'editor', brightness: 17, glassTransparency: 65, textBrightness: 100,
  })), KEY);
  await page.reload();
  await wallpaper(page, 'sakura');
  await openSettings(page);
  await check('17', '65', '100');
  await expect(page.getByLabel('Background', { exact: true })).toHaveValue('website');
});

test('coastal defaults, isolated brightness and keyboard/mobile hamburger controls persist', async ({ page }, info) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  expect(await page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([3840, 2160]);
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.8)');
  await expect(page.locator('#appearance-menu')).toBeHidden();
  await openSettings(page);
  await expect(page.locator('#appearance')).toHaveAttribute('aria-expanded', 'true');
  const ink = await page.locator('#editor').evaluate(element => getComputedStyle(element).color);
  await setBrightness(page, 18);
  await expect(page.locator('#wallpaper-level')).toHaveText('18%');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.18)');
  expect(await page.locator('#editor').evaluate(element => getComputedStyle(element).color)).toBe(ink);
  await expect(page.locator('#app')).toHaveCSS('filter', 'none');
  await page.keyboard.press('Escape');
  await expect(page.locator('#appearance-menu')).toBeHidden();
  await page.reload();
  await wallpaper(page, 'deepseafoam');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.18)');
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await wallpaper(page, 'harbor-daylight');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum');
  await wallpaper(page, 'plum');
  await openSettings(page);
  await page.getByLabel('Background', { exact: true }).selectOption('website');
  await wallpaper(page, 'plum');
  await expect(page.locator('#wallpaper-credit')).toHaveText('Julia Filirovska / Pexels');
  await setBrightness(page, 45);
  await page.screenshot({ path: info.outputPath('muted-plum-settings.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 844 });
  await expect.poll(() => page.locator('#appearance-menu').evaluate(element => {
    const box = element.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
  })).toBe(true);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('wallpaper-mobile.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.locator('#appearance')).toHaveAttribute('aria-expanded', 'false');
});

test('custom raster file survives reload separately from code and reset removes the stored file', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  const workspace = await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'));
  await openSettings(page);
  await page.locator('#wallpaper-file').setInputFiles({ name: 'my-background.png', mimeType: 'image/png', buffer: customImage });
  await wallpaper(page, 'custom');
  await expect(page.locator('#wallpaper-file-name')).toHaveText('my-background.png');
  expect(await page.locator('#wallpaper img').getAttribute('src')).toMatch(/^blob:/);
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY);
  expect(saved.custom).toEqual({ type: 'file' });
  expect(JSON.stringify(saved).length).toBeLessThan(512);
  expect(await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'))).toBe(workspace);
  await page.reload();
  await wallpaper(page, 'custom');
  await openSettings(page);
  await expect(page.locator('#wallpaper-file-name')).toHaveText('my-background.png');
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await wallpaper(page, 'deepseafoam');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.8)');
  expect(await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('cotg.wallpapers.v1', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const database = open.result;
      const transaction = database.transaction('images');
      const record = transaction.objectStore('images').get('custom');
      transaction.oncomplete = () => { database.close(); resolve(record.result === undefined); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  }))).toBe(true);
});

test('theme glass slider controls all surfaces without fading text and survives pending images, reload and reset', async ({ page, context }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('deepseafoam');
  await openSettings(page);
  const glass = page.getByLabel('Glass transparency', { exact: true });
  expect((await glass.boundingBox())!.y).toBeGreaterThan((await page.getByLabel('Brightness', { exact: true }).boundingBox())!.y);
  const ink = await page.locator('#editor').evaluate(element => getComputedStyle(element).color);
  const setGlass = async (value: number) => {
    await glass.evaluate((input: HTMLInputElement, value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await expect(page.locator('#glass-level')).toHaveText(`${value}%`);
  };
  const alphas = () => page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d')!;
    return ['.topbar', '#editor', '.io-column', '.toolbar', '.filebar', '.editor-footer', '#editor-theme', '.appearance-menu', '#help-dialog'].map(selector => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(document.querySelector(selector)!).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3];
    });
  });
  for (const [value, alpha] of [[0, 255], [100, 0], [65, 89]]) {
    await setGlass(value);
    expect(await alphas()).toEqual(Array(9).fill(alpha));
  }
  await glass.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(glass).toHaveValue('64');
  expect(await page.locator('#editor').evaluate(element => getComputedStyle(element).color)).toBe(ink);
  await expect(page.locator('#editor')).toHaveCSS('opacity', '1');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(1)');
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
  await wallpaper(page, 'sakura');
  await openSettings(page);
  await expect(glass).toHaveValue('77');
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('https://glass.example/held.png', async route => {
    await gate;
    await route.fulfill({ contentType: 'image/png', body: pixel });
  });
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill('https://glass.example/held.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  try {
    await expect(page.locator('#wallpaper-status')).toHaveText('Loading wallpaper...');
    await setGlass(20);
  } finally { release(); }
  await wallpaper(page, 'custom');
  await expect(glass).toHaveValue('20');
  await page.reload();
  await wallpaper(page, 'custom');
  await openSettings(page);
  await expect(glass).toHaveValue('20');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).glassTransparency, KEY)).toBe(20);
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await setGlass(100);
  await expect(page.locator('.topbar')).toHaveCSS('background-color', 'rgb(199, 233, 251)');
  await expect(page.locator('#editor')).toHaveCSS('background-color', 'rgb(223, 243, 255)');
  await session.detach();
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await wallpaper(page, 'sakura');
  await expect(glass).toHaveValue('77');
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--glass-tint-override'))).toBe('23%');
});

test('text brightness starts at its supplied default, brightens glyphs only and preserves live gain', async ({ page }) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('deepseafoam');
  await page.locator('.monaco-editor textarea').first().focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText('// Brightness probe\nconst value = 42;');
  await expect(page.locator('.view-lines .mtki').first()).toContainText('Brightness probe');
  await openSettings(page);
  const slider = page.getByLabel('Text brightness', { exact: true });
  await expect(slider).toBeEnabled();
  await expect(slider).toHaveValue('44');
  await expect(page.locator('#text-brightness-level')).toHaveText('+44%');
  expect((await slider.boundingBox())!.y).toBeGreaterThan((await page.getByLabel('Glass transparency', { exact: true }).boundingBox())!.y);
  await slider.evaluate((input: HTMLInputElement) => {
    input.value = '0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(await page.locator('html').getAttribute('data-text-brightness')).toBeNull();
  const colors = () => page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d')!;
    return [...document.querySelectorAll('.view-lines .mtki, .line-numbers, .panel-heading h2, #run-state')]
      .sort((a, b) => `${a.className}:${a.textContent}`.localeCompare(`${b.className}:${b.textContent}`)).map(element => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(element).webkitTextFillColor;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    });
  });
  const surfaces = () => page.evaluate(() => ({
    backgrounds: ['.topbar', '#editor', '.io-column', '.appearance-menu'].map(selector =>
      getComputedStyle(document.querySelector(selector)!).backgroundColor),
    wallpaper: getComputedStyle(document.querySelector('#wallpaper')!).filter,
    editorFilter: getComputedStyle(document.querySelector('#editor')!).filter,
    opacity: getComputedStyle(document.querySelector('#editor')!).opacity,
  }));
  const baseColors = await colors();
  expect(baseColors.length).toBeGreaterThan(4);
  const baseSurfaces = await surfaces();
  const before = await page.locator('#run-state').screenshot();
  const setGain = async (value: number) => {
    await slider.evaluate((input: HTMLInputElement, value) => {
      input.value = String(value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await expect(page.locator('#text-brightness-level')).toHaveText(`+${value}%`);
  };
  await setGain(100);
  expect(await colors()).toEqual(baseColors.map(rgb => rgb.map(channel => Math.min(255, channel * 2))));
  await setGain(200);
  expect(await colors()).toEqual(baseColors.map(rgb => rgb.map(channel => Math.min(255, channel * 3))));
  expect(await surfaces()).toEqual(baseSurfaces);
  await page.reload();
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await expect(slider).toHaveValue('200');
  await setGain(100);
  expect(await colors()).toEqual(baseColors.map(rgb => rgb.map(channel => Math.min(255, channel * 2))));
  expect(await surfaces()).toEqual(baseSurfaces);
  expect(Buffer.compare(before, await page.locator('#run-state').screenshot())).not.toBe(0);
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveValue('99');
  await setGain(0);
  expect(await colors()).toEqual(baseColors);
  expect(await page.locator('html').getAttribute('data-text-brightness')).toBeNull();
  await setGain(50);
  await page.keyboard.press('Escape');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
  await wallpaper(page, 'sakura');
  await openSettings(page);
  await expect(slider).toHaveValue('200');
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('https://text-brightness.example/held.png', async route => {
    await gate;
    await route.fulfill({ contentType: 'image/png', body: pixel });
  });
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill('https://text-brightness.example/held.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  try {
    await expect(page.locator('#wallpaper-status')).toHaveText('Loading wallpaper...');
    await setGain(30);
  } finally { release(); }
  await wallpaper(page, 'custom');
  await page.reload();
  await wallpaper(page, 'custom');
  await openSettings(page);
  await expect(slider).toHaveValue('30');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).textBrightness, KEY)).toBe(30);
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await wallpaper(page, 'sakura');
  await expect(slider).toHaveValue('200');
  await expect(page.locator('#text-brightness-level')).toHaveText('+200%');
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (property, value?) => property === '-webkit-text-fill-color'
      ? false : value === undefined ? supports(property) : supports(property, value);
  });
  await page.reload();
  await openSettings(page);
  await expect(slider).toBeDisabled();
  await expect(page.locator('#text-brightness-hint')).toContainText('unavailable in this browser');
});

test('Academia palettes have matching native 4K wallpapers and coordinated website colors', async ({ page }, info) => {
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await page.getByLabel('Background', { exact: true }).selectOption('website');
  await page.keyboard.press('Escape');
  const consoleColor = await page.locator('#console').evaluate(element => getComputedStyle(element).color);
  for (const [id, scheme, file, hash, photo] of [
    ['dark-academia', 'dark', 'dark-academia-reading.webp', '62a5b82acdb0273a2ba1ba7d378f15721d6dc42a2d6174184abd1fded8f3c0e5', '1846422'],
    ['light-academia', 'light', 'light-academia-coffee.webp', 'a8e3d627a7581115bea035089760c128856dabd59036bcda0282a8653174524c', '4346325'],
  ]) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(id);
    await wallpaper(page, id);
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
    await expect(page.locator('#editor')).toHaveCSS('color-scheme', scheme);
    await expect.poll(() => page.locator('.view-line span').evaluateAll(elements => {
      const leaf = (text: string) => elements.find(element => !element.childElementCount && element.textContent === text);
      const keyword = leaf('const');
      const bracket = leaf('{');
      return !!keyword && !!bracket && getComputedStyle(keyword).color === getComputedStyle(bracket).color;
    })).toBe(true);
    expect(await page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([3840, 2160]);
    expect(await page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => new URL(image.src).pathname)).toMatch(new RegExp(`/wallpapers/${file.replace('.', '\\.')}$`));
    await expect(page.locator('#wallpaper-credit')).toHaveAttribute('href', new RegExp(photo));
    expect(await page.locator('#wallpaper img').evaluate(async (image: HTMLImageElement) => {
      const response = await fetch(image.src);
      if (!response.ok) throw new Error('Selected Academia image is unavailable.');
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    })).toBe(hash);
    expect(await page.locator('#console').evaluate(element => getComputedStyle(element).color)).not.toBe(consoleColor);
    await page.screenshot({ path: info.outputPath(`${id}.png`), fullPage: true });
    await page.reload();
    await wallpaper(page, id);
    await expect(page.getByLabel('Code editor theme', { exact: true })).toHaveValue(id);
  }
});

test('HTTPS images need no CORS, suppress referrers and retain the prior source on bad input', async ({ page }) => {
  const url = 'https://wallpaper.example/photo.png';
  await page.route('https://wallpaper.example/**', route => route.fulfill(
    route.request().url() === url ? { contentType: 'image/png', body: pixel } : { status: 404 },
  ));
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill(url);
  const request = page.waitForRequest(url);
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  expect((await request).headers().referer).toBeUndefined();
  await wallpaper(page, 'custom');
  await expect(page.locator('#wallpaper img')).toHaveAttribute('src', url);
  await page.reload();
  await wallpaper(page, 'custom');
  await openSettings(page);
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill('https://wallpaper.example/missing.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await expect(page.locator('#notice')).toContainText('could not be loaded');
  await expect(page.locator('#wallpaper img')).toHaveAttribute('src', url);
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill('http://wallpaper.example/photo.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await expect(page.locator('#notice')).toContainText('HTTPS image link');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).custom.url, KEY)).toBe(url);
  await page.locator('#wallpaper-file').setInputFiles({ name: 'not-an-image.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
  await expect(page.locator('#notice')).toContainText('could not be loaded');
  await expect(page.locator('#wallpaper img')).toHaveAttribute('src', url);
});

test('a late image request cannot overwrite a newer preset, brightness or website-theme choice', async ({ page }) => {
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const url = 'https://wallpaper.example/slow.png';
  await page.route(url, async route => { await blocked; await route.fulfill({ contentType: 'image/png', body: pixel }); });
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await page.getByLabel('HTTPS wallpaper image link', { exact: true }).fill(url);
  const requested = page.waitForRequest(url);
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await requested;
  await setBrightness(page, 27);
  await page.getByLabel('Background', { exact: true }).selectOption('sakura');
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await wallpaper(page, 'harbor-daylight');
  const response = page.waitForResponse(url);
  release();
  await (await response).finished();
  await page.waitForLoadState('networkidle');
  await wallpaper(page, 'harbor-daylight');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.27)');
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY);
  expect(saved.choice).toBe('website');
  expect(saved.brightness).toBe(27);
});

test('a pending theme image preserves an unsubmitted wallpaper link and Apply uses that draft', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/wallpapers/harbor-daylight.webp', async route => { await gate; await route.continue(); });
  await page.route('https://draft.example/*.png', route => route.fulfill({ contentType: 'image/png', body: pixel }));
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  const link = page.getByLabel('HTTPS wallpaper image link', { exact: true });
  await openSettings(page);
  await link.fill('https://draft.example/previous.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await expect(page.locator('#wallpaper img')).toHaveAttribute('src', 'https://draft.example/previous.png');
  await page.keyboard.press('Escape');
  const requested = page.waitForRequest('**/wallpapers/harbor-daylight.webp');
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await requested;
  await openSettings(page);
  await link.fill('https://draft.example/draft.png');
  release();
  await wallpaper(page, 'harbor-daylight');
  await expect(link).toHaveValue('https://draft.example/draft.png');
  await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
  await expect(page.locator('#wallpaper img')).toHaveAttribute('src', 'https://draft.example/draft.png');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).custom.url, KEY)).toBe('https://draft.example/draft.png');
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await expect(link).toHaveValue('');
  await wallpaper(page, 'harbor-daylight');
});

test('rapid theme reversals share bundled decodes and reuse loaded images without network', async ({ page }) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function () {
      if (this.src.includes('/wallpapers/')) {
        const key = `decode:${new URL(this.src).pathname}`;
        sessionStorage.setItem(key, String(Number(sessionStorage.getItem(key) ?? 0) + 1));
      }
      return decode.call(this);
    };
  });
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/wallpapers/harbor-daylight.webp', async route => {
    await delayed;
    await route.continue();
  });
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  const requested = page.waitForRequest('**/wallpapers/harbor-daylight.webp');
  await page.locator('#theme').click();
  await requested;
  await page.evaluate(() => {
    const toggle = document.querySelector<HTMLButtonElement>('#theme')!;
    for (let count = 0; count < 20; count++) toggle.click();
  });
  release();
  await wallpaper(page, 'harbor-daylight');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => Number(sessionStorage.getItem(`decode:${new URL('./wallpapers/harbor-daylight.webp', document.baseURI).pathname}`)))).toBe(1);
  await page.route('**/wallpapers/*.webp', route => route.abort());
  for (const id of ['deepseafoam', 'harbor-daylight', 'deepseafoam']) {
    await page.locator('#theme').click();
    await wallpaper(page, id);
    await expect.poll(() => page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth === 3840)).toBe(true);
  }
  await expect(page.locator('#notice')).toBeHidden();
});

test('a genuinely failed bundled image remains explicit and can recover on a later selection', async ({ page }) => {
  let requests = 0;
  await page.route('**/wallpapers/harbor-daylight.webp', route => ++requests === 1 ? route.abort() : route.continue());
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await page.locator('#theme').click();
  await expect(page.locator('#notice')).toContainText('could not be loaded');
  await wallpaper(page, 'deepseafoam');
  await page.locator('#theme').click();
  await page.locator('#theme').click();
  await wallpaper(page, 'harbor-daylight');
  expect(requests).toBe(2);
  await expect(page.locator('#notice')).toBeHidden();
});

test('unavailable file storage is explicitly session-only and never persists a broken file reference', async ({ page }) => {
  await page.addInitScript(() => {
    indexedDB.open = () => { throw new DOMException('Storage blocked for test', 'SecurityError'); };
  });
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await openSettings(page);
  await page.locator('#wallpaper-file').setInputFiles({ name: 'session.png', mimeType: 'image/png', buffer: customImage });
  await wallpaper(page, 'custom');
  await expect(page.locator('#notice')).toContainText('available only on this page');
  await expect(page.locator('#wallpaper-status')).toContainText('Session only');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).choice, KEY)).toBe('website');
  await page.reload();
  await wallpaper(page, 'deepseafoam');
});

test('blocked preference writes report session-only changes without affecting project saves', async ({ page }) => {
  await page.addInitScript(key => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Preference storage full for test', 'QuotaExceededError');
      set.call(this, name, value);
    };
  }, KEY);
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await expect(page.locator('#notice')).toContainText('Changes apply only to this page');
  await openSettings(page);
  await page.getByLabel('Background', { exact: true }).selectOption('midnight');
  await wallpaper(page, 'midnight');
  await expect(page.locator('#wallpaper-status')).toContainText('Session only');
  expect(await page.evaluate(key => localStorage.getItem(key), KEY)).toBeNull();
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await expect(page.locator('#save-state')).toHaveText('Saved on this device');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).theme)).toBe('light');
  await page.reload();
  await wallpaper(page, 'harbor-daylight');
});

test('malformed preferences remain untouched until reset; no-wallpaper and zero brightness are usable', async ({ page }) => {
  await page.addInitScript(key => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, '{"version":99}');
  }, KEY);
  await page.goto('./');
  await wallpaper(page, 'deepseafoam');
  await expect(page.locator('#notice')).toContainText('have not been overwritten');
  await openSettings(page);
  await page.getByLabel('Background', { exact: true }).selectOption('none');
  await wallpaper(page, 'none');
  await expect(page.locator('#wallpaper img')).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), KEY)).toBe('{"version":99}');
  await page.getByRole('button', { name: 'Reset wallpaper settings', exact: true }).click();
  await wallpaper(page, 'deepseafoam');
  await setBrightness(page, 0);
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0)');
  await page.reload();
  await wallpaper(page, 'deepseafoam');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0)');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(page.locator('#wallpaper')).toBeHidden();
});

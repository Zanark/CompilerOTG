import { test, expect, type Page } from '@playwright/test';
import { newWorkspace } from '../../src/workspace.ts';

async function selectedWallpaper(page: Page, id: string) {
  await expect(page.locator('#wallpaper')).toHaveAttribute('data-wallpaper', id);
  if (id !== 'none') await expect.poll(() => page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(id === 'midnight' ? 3200 : 3840);
}

test('all families coordinate the entire website, switch both variants and survive reload', async ({ page }, info) => {
  await page.goto('./');
  const selector = page.getByLabel('Code editor theme', { exact: true });
  await expect(selector.locator('option[value="auto"]')).toHaveText('Default (theme)');
  await selector.selectOption('auto');
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents);
  const pairs = [
    ['deepseafoam', 'harbor-daylight', 'deepseafoam', 'harbor-daylight'],
    ['midnight', 'campfire-light', 'midnight', 'campfire'],
    ['plum', 'plum-light', 'plum', 'sakura'],
    ['dark-academia', 'light-academia', 'dark-academia', 'light-academia'],
    ['aurora', 'glacier', 'aurora', 'glacier'],
  ];
  for (const [dark, light, darkPhoto, lightPhoto] of pairs) {
    await selector.selectOption(dark);
    await expect(page.locator('html')).toHaveAttribute('data-palette', dark);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await selectedWallpaper(page, darkPhoto);
    await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
    await expect(selector).toHaveValue(light);
    await expect(page.locator('html')).toHaveAttribute('data-palette', light);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await selectedWallpaper(page, lightPhoto);
    if (light === 'campfire-light') {
      await expect(selector.locator('option:checked')).toHaveText('Campfire');
      await expect(page.locator('#wallpaper-credit')).toHaveText(/Mikhail Nilov/);
      await expect(page.locator('#wallpaper-credit')).toHaveAttribute('href', /6623922/);
    }
    if (light === 'plum-light') {
      await expect(selector.locator('option:checked')).toHaveText('Sakura');
      await expect(page.locator('#wallpaper-credit')).toHaveAttribute('href', /9207849/);
      await expect(page.locator('html')).toHaveCSS('--code-background', '#dff3ff');
    }
    expect(await page.locator('#console').evaluate(element => {
      const css = getComputedStyle(element);
      return css.color === getComputedStyle(document.querySelector('.brand')!).color
        && css.getPropertyValue('--heading').trim() === (document.documentElement.dataset.palette === 'plum-light' ? '#153b69' : css.getPropertyValue('--code-heading').trim())
        && css.getPropertyValue('--surface').trim() === css.getPropertyValue('--code-surface').trim();
    })).toBe(true);
    await page.reload();
    await expect(selector).toHaveValue(light);
    await expect(page.locator('#editor')).toHaveAttribute('data-code-theme', light);
    await selectedWallpaper(page, lightPhoto);
    if (['light-academia', 'campfire-light', 'plum-light'].includes(light)) {
      await page.screenshot({ path: info.outputPath(`${light}.png`), fullPage: true });
    }
    await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
    await expect(selector).toHaveValue(dark);
    await selectedWallpaper(page, darkPhoto);
    if (dark === 'midnight') {
      await expect(page.locator('#wallpaper-credit')).toHaveText('jaqor / Pexels');
      await expect(page.locator('#wallpaper-credit')).toHaveAttribute('href', /33820641/);
      await expect(page.locator('#wallpaper img')).toHaveAttribute('src', /midnight-blood-moon\.webp\?photo=33820641$/);
      await expect(page.locator('html')).toHaveCSS('--code-background', '#080d20');
      await expect(page.locator('html')).toHaveCSS('--code-accent', '#f39380');
      expect(await page.locator('#wallpaper img').evaluate(async (image: HTMLImageElement) => {
        const response = await fetch(image.src);
        if (!response.ok) throw new Error('Selected Midnight image is unavailable.');
        return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()))]
          .map(byte => byte.toString(16).padStart(2, '0')).join('');
      })).toBe('64635d7cb34d05bf6921e6237c455dc25c4216971d17fbe20435c7353f0f33c0');
    }
    if (['campfire', 'midnight'].includes(dark)) {
      await page.screenshot({ path: info.outputPath(`${dark}.png`), fullPage: true });
    }
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents)).toEqual(original);
});

for (const photo of [
  { theme: 'aurora', author: 'Tobias Bjorkli', id: '1663376', sha256: '9f706e18264e33d5a1b0994937edc5a4a5fd997dd11e039fd4e381e8b2c743d5' },
  { theme: 'glacier', author: 'Kristoffer Brink Jonsson', id: '1647220', sha256: 'd2d98a1046cfb019712f4b39cd53f5dc977b38f7836bd16b920ddc748a80fb97' },
]) {
  test(`${photo.theme} loads the owner's exact photograph and retains attribution after reload`, async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(photo.theme);
    await selectedWallpaper(page, photo.theme);
    const image = page.locator('#wallpaper img');
    await expect(image).toHaveAttribute('src', new RegExp(`/${photo.theme}\\.webp$`));
    const digest = await image.evaluate(async (image: HTMLImageElement) => {
      const response = await fetch(image.src);
      if (!response.ok) throw new Error('Selected photograph is unavailable.');
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()))]
        .map(byte => byte.toString(16).padStart(2, '0')).join('');
    });
    expect(digest).toBe(photo.sha256);
    await page.reload();
    await expect(page.getByLabel('Code editor theme', { exact: true })).toHaveValue(photo.theme);
    await selectedWallpaper(page, photo.theme);
    await expect(image).toHaveAttribute('src', new RegExp(`/${photo.theme}\\.webp$`));
    await expect(page.locator('#wallpaper-credit')).toHaveText(`${photo.author} / Pexels`);
    await expect(page.locator('#wallpaper-credit')).toHaveAttribute('href', `https://www.pexels.com/photo/${photo.id}/`);
  });
}

test('Paper is absent from both pickers and legacy saves retain code, inputs and breakpoints', async ({ page }) => {
  const project = newWorkspace();
  project.documents.python = { source: 'print("preserve")', stdin: 'input\n', breakpoints: [1] };
  await page.addInitScript(project => {
    if (!localStorage.getItem('cotg.workspace.v1')) {
      localStorage.setItem('cotg.workspace.v1', JSON.stringify({ ...project, theme: 'light', editorTheme: 'paper' }));
      localStorage.setItem('cotg.wallpaper.v1', JSON.stringify({ version: 1, choice: 'paper', brightness: 23 }));
    }
  }, project);
  await page.goto('./');
  const selector = page.getByLabel('Code editor theme', { exact: true });
  await expect(selector).toHaveValue('auto');
  await expect(selector.locator('option[value="paper"], option[value="paper-dark"]')).toHaveCount(0);
  await expect(page.locator('#wallpaper-preset option[value="paper"]')).toHaveCount(0);
  await selectedWallpaper(page, 'harbor-daylight');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.23)');
  await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
  await selectedWallpaper(page, 'deepseafoam');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents)).toEqual(project.documents);
  await page.reload();
  await expect(selector).toHaveValue('auto');
  await selectedWallpaper(page, 'deepseafoam');
});

test('wallpaper-only overrides never change the palette; explicit theme changes restore the matching image', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('light-academia');
  await selectedWallpaper(page, 'light-academia');
  await page.getByRole('button', { name: 'Wallpaper settings', exact: true }).click();
  for (const photo of ['campfire', 'midnight', 'none']) {
    await page.getByLabel('Background', { exact: true }).selectOption(photo);
    await selectedWallpaper(page, photo);
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'light-academia');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('#editor')).toHaveAttribute('data-code-theme', 'light-academia');
  }
  await page.keyboard.press('Escape');
  await page.reload();
  await selectedWallpaper(page, 'none');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'light-academia');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('midnight');
  await selectedWallpaper(page, 'midnight');
});

test('saved legacy editor-only selections become coherent without changing documents or custom wallpaper', async ({ page }) => {
  const project = newWorkspace();
  project.editorTheme = 'light-academia';
  project.theme = 'dark';
  project.documents.python = { source: 'print("preserve")', stdin: 'input\n', breakpoints: [1] };
  await page.addInitScript(project => {
    if (!localStorage.getItem('cotg.workspace.v1')) {
      localStorage.setItem('cotg.workspace.v1', JSON.stringify(project));
      localStorage.setItem('cotg.wallpaper.v1', JSON.stringify({ version: 1, choice: 'none', brightness: 29 }));
    }
  }, project);
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'light-academia');
  await selectedWallpaper(page, 'none');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.29)');
  await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
  await selectedWallpaper(page, 'dark-academia');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents)).toEqual(project.documents);
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.45)');
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await selectedWallpaper(page, 'light-academia');
  await expect(page.locator('#wallpaper')).toHaveCSS('filter', 'brightness(0.29)');
});

test('restyled dropdowns support pointer, keyboard, mobile and opaque accessibility fallback', async ({ page }, info) => {
  await page.goto('./');
  const language = page.getByLabel('Programming language', { exact: true });
  await language.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(language).toHaveValue('java');
  await language.selectOption('c');
  const themes = page.getByLabel('Code editor theme', { exact: true });
  await themes.click();
  if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
    await expect(themes).toHaveCSS('appearance', 'base-select');
    await themes.getByRole('option', { name: 'Campfire', exact: true }).click();
    await expect(themes).toHaveValue('campfire-light');
  } else {
    await page.keyboard.press('Escape');
    await themes.selectOption('campfire-light');
  }
  await selectedWallpaper(page, 'campfire');
  await themes.click();
  await page.screenshot({ path: info.outputPath('campfire-dropdown.png'), fullPage: true });
  await page.keyboard.press('Escape');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(language).toBeVisible();
    await expect(page.locator('#language-logo')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeVisible();
  }
  await page.screenshot({ path: info.outputPath('campfire-mobile.png'), fullPage: true });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await expect(page.locator('.io-column')).toHaveCSS('backdrop-filter', 'none');
  await expect(themes).toHaveCSS('background-color', 'rgb(125, 48, 37)');
});

test('retired Midnight Light and dark Campfire saves restore the single light counterpart', async ({ browser }) => {
  for (const retired of ['midnight-light', 'campfire']) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const project = newWorkspace();
    project.documents.csharp = { source: 'int count = 6;', stdin: 'keep\n', breakpoints: [1] };
    await page.addInitScript(({ project, retired }) => {
      if (!localStorage.getItem('cotg.workspace.v1')) localStorage.setItem('cotg.workspace.v1', JSON.stringify({ ...project, editorTheme: retired }));
    }, { project, retired });
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    const themes = page.getByLabel('Code editor theme', { exact: true });
    await expect(themes).toHaveValue('campfire-light');
    await expect(themes.locator('option[value="campfire"], option[value="midnight-light"]')).toHaveCount(0);
    await selectedWallpaper(page, 'campfire');
    await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
    await expect(themes).toHaveValue('midnight');
    await selectedWallpaper(page, 'midnight');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents)).toEqual(project.documents);
    await context.close();
  }
});

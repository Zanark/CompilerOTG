import { test, expect, type Page } from '@playwright/test';

async function pixel(page: Page, selector: string, inset = false) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`Missing visible ${selector}`);
  const screenshot = await page.screenshot();
  return page.evaluate(async ({ bytes, x, y }) => {
    const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const rgba = [...context.getImageData(x, y, 1, 1).data];
    image.close();
    return rgba;
  }, { bytes: [...screenshot], x: Math.floor(box.x + (inset ? 3 : box.width - 45)), y: Math.floor(box.y + (inset ? 3 : box.height / 2)) });
}

test('compact floating language logos preserve a 40% shorter toolbar, selections, reload and mobile layout', async ({ page }) => {
  await page.goto('./');
  const logo = page.locator('#language-logo');
  await expect.poll(async () => (await page.locator('.toolbar').boundingBox())!.height).toBeCloseTo(76 * .6, 1);
  await expect(page.locator('.topbar')).toHaveCSS('height', '46px');
  const selector = page.getByLabel('Programming language', { exact: true });
  await expect(selector).toHaveCSS('padding-left', '12px');
  const ids = await selector.locator('option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  for (const id of ids) {
    await selector.selectOption(id);
    await expect(logo).toHaveAttribute('src', `./languages/${id}.svg`);
    await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    const geometry = await logo.evaluate(image => {
      const box = image.getBoundingClientRect();
      const select = document.querySelector('#language')!.getBoundingClientRect();
      return { width: box.width, height: box.height, before: box.right <= select.left };
    });

    expect(geometry).toEqual({ width: 32, height: 32, before: true });
    expect(await selector.evaluate(select => {
      const css = getComputedStyle(select);
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d')!;
      context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      const text = (select as HTMLSelectElement).selectedOptions[0].text;
      const width = context.measureText(text).width + parseFloat(css.letterSpacing) * (text.length - 1);
      const picker = CSS.supports('appearance', 'base-select')
        ? parseFloat(getComputedStyle(select, '::picker-icon').width) + parseFloat(css.columnGap) : 0;
      return width <= select.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - picker;
    })).toBe(true);
    await expect(logo).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(logo).toHaveCSS('border-width', '0px');
    await expect(logo).toHaveCSS('filter', /drop-shadow/);
  }
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeDisabled();
  await page.reload();
  await expect(selector).toHaveValue('java');
  await expect(logo).toHaveAttribute('src', './languages/java.svg');
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(logo).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await page.locator('.toolbar').boundingBox())!.height).toBeGreaterThanOrEqual(76 * .6);
  for (const selector of ['#language-logo', '#language', '#run']) {
    expect(await page.locator(selector).evaluate(element => {
      const box = element.getBoundingClientRect();
      const bar = document.querySelector('.toolbar')!.getBoundingClientRect();
      return box.top >= bar.top && box.bottom <= bar.bottom;
    })).toBe(true);
  }
});

test('all light palettes keep pastel buttons with dark readable labels', async ({ page }) => {
  await page.goto('./');
  await page.addStyleTag({ content: '#wallpaper { background: black !important; } #wallpaper img { visibility: hidden !important; }' });
  for (const theme of ['harbor-daylight', 'plum-light', 'light-academia', 'campfire-light']) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(theme);
    await expect(page.locator('html')).toHaveAttribute('data-palette', theme);
    const colors = await page.locator('#run').evaluate(button => {
      const css = getComputedStyle(button);
      const channels = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const background = channels(css.backgroundColor);
      const foreground = channels(css.color);
      const luminance = (rgb: number[]) => rgb.map(value => {
        const channel = value / 255;
        return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
      return { minimum: Math.min(...background), contrast: (luminance(background) + .05) / (luminance(foreground) + .05) };
    });
    expect(colors.minimum).toBeGreaterThan(150);
    expect(colors.contrast).toBeGreaterThan(4.5);
    if (theme === 'campfire-light') {
      const rgb = await page.locator('#run').evaluate(button => getComputedStyle(button).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map(Number));
      expect(rgb[0] - Math.max(rgb[1], rgb[2])).toBeGreaterThan(50);
    }
  }
});

test('light editor syntax and secondary UI text contrast with actual glass over black and white wallpapers', async ({ page }, info) => {
  const programs = {
    javascript: '// contrast probe\nconst value = 42; console.log("fire", value);',
    typescript: '// contrast probe\nconst value: number = 42; console.log("fire", value);',
    python: '# contrast probe\nvalue = 42\nprint("fire", value)',
    c: '// contrast probe\n#include <stdio.h>\nint main(void) { printf("fire %d", 42); return 0; }',
    cpp: '// contrast probe\n#include <iostream>\nint main() { std::cout << "fire " << 42; return 0; }',
    csharp: '// contrast probe\nint value = 42; System.Console.WriteLine("fire " + value);',
    php: '<?php\n// contrast probe\n$value = 42; echo "fire " . $value;',
    lua: '-- contrast probe\nlocal value = 42\nprint("fire", value)',
    sql: '-- contrast probe\nSELECT 42 AS value, \'fire\' AS message;',
    java: '// contrast probe\nclass Main { public static void main(String[] args) { System.out.println("fire " + 42); } }',
  };
  const luminance = (rgb: number[]) => rgb.slice(0, 3).map(value => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  }).reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
  await page.goto('./');
  for (const theme of ['harbor-daylight', 'plum-light', 'light-academia', 'campfire-light']) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(theme);
    await expect(page.locator('.view-lines .mtki').first()).toBeVisible();
    const text = await page.evaluate(() => {
      const read = (selector: string, surface: string) => [...document.querySelectorAll(selector)].map(element => ({
        name: `${selector}: ${element.textContent?.trim().slice(0, 40)}`,
        surface,
        color: getComputedStyle(element).color.match(/[\d.]+/g)!.slice(0, 3).map(Number),
      }));
      return [
        ...read('.brand, .brand-accent, #editor-theme', '.topbar'),
        ...read('.file-tab, .file-icon', '.filebar'),
        ...read('.panel-heading h2, .console-empty, #run-state, .debugger-panel summary', '#console'),
        ...read('#stdin', '#stdin'),
        ...read('.workspace-meta', '.workspace-meta'),
        { name: 'input placeholder', surface: '#stdin', color: getComputedStyle(document.querySelector('#stdin')!, '::placeholder').color.match(/[\d.]+/g)!.slice(0, 3).map(Number) },
      ];
    });
    for (const [language, program] of Object.entries(programs)) {
      await page.getByLabel('Programming language', { exact: true }).selectOption(language);
      await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
      await page.keyboard.press('Control+KeyA');
      await page.keyboard.insertText(program);
      await page.keyboard.press('Escape');
      await expect(page.locator('.view-lines .mtki').first()).toContainText('contrast probe');
      text.push(...await page.locator('.view-lines span[class], .line-numbers').evaluateAll((elements, language) => elements.map(element => ({
        name: `${language}: ${element.textContent?.trim().slice(0, 40)}`,
        surface: '#editor',
        color: getComputedStyle(element).color.match(/[\d.]+/g)!.slice(0, 3).map(Number),
      })), language));
    }
    await page.getByLabel('Programming language', { exact: true }).selectOption('cpp');
    for (const backdrop of ['black', 'white']) {
      const style = await page.addStyleTag({ content: `#wallpaper { background: ${backdrop} !important; } #wallpaper img { visibility: hidden !important; }` });
      const surfaces = new Map<string, number>();
      for (const selector of new Set(text.map(item => item.surface))) surfaces.set(selector, luminance(await pixel(page, selector, true)));
      for (const item of text) {
        const foreground = luminance(item.color);
        const background = surfaces.get(item.surface)!;
        const contrast = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
        expect(contrast, `${theme}, ${backdrop}, ${item.name}`).toBeGreaterThanOrEqual(4.5);
      }
      await style.evaluate(style => style.remove());
    }
    await expect.poll(() => page.locator('#wallpaper img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await page.screenshot({ path: info.outputPath(`${theme}-readability.png`), fullPage: true });
  }
});

test('both glass windows actually transmit wallpaper colors in dark and light mode', async ({ page }) => {
  await page.route('https://glass.example/*.svg', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path fill="${route.request().url().includes('red') ? '#ff0000' : '#0000ff'}" d="M0 0h100v100H0z"/></svg>`,
  }));
  await page.goto('./');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
    const measurements: number[][][] = [];
    for (const color of ['red', 'blue']) {
      await page.getByRole('button', { name: 'Wallpaper settings', exact: true }).click();
      await page.getByRole('textbox', { name: 'HTTPS wallpaper image link' }).fill(`https://glass.example/${color}.svg`);
      await page.getByRole('button', { name: 'Apply wallpaper link', exact: true }).click();
      await expect(page.locator('#wallpaper img')).toHaveAttribute('src', `https://glass.example/${color}.svg`);
      await page.keyboard.press('Escape');
      measurements.push([await pixel(page, '#editor'), await pixel(page, '#console'), await pixel(page, '#stdin')]);
    }
    for (let pane = 0; pane < measurements[0].length; pane++) {
      expect(measurements[0][pane][0] - measurements[1][pane][0]).toBeGreaterThan(30);
      expect(measurements[1][pane][2] - measurements[0][pane][2]).toBeGreaterThan(30);
    }
    for (const pane of ['#editor-pane', '.io-column']) {
      await expect(page.locator(pane)).toHaveCSS('backdrop-filter', 'blur(14px) saturate(1.15)');
      await expect(page.locator(pane)).toHaveCSS('border-radius', '0px');
    }
  }
});

test('reduced transparency restores opaque readable panes without blur', async ({ page, context }) => {
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await page.goto('./');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches)).toBe(true);
  for (const pane of ['#editor-pane', '.io-column', '.topbar']) await expect(page.locator(pane)).toHaveCSS('backdrop-filter', 'none');
  expect(await page.locator('#editor').evaluate(element => getComputedStyle(element).backgroundColor)).toMatch(/^rgb\(/);
  await session.detach();
});

test('every workspace top bar keeps generous symmetric side padding and aligned controls on desktop and narrow screens', async ({ page }) => {
  await page.goto('./');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const bars = await page.locator('.topbar, .toolbar, .filebar, .panel-heading').evaluateAll(elements => elements.map(element => {
      const css = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      const children = [...element.children].filter(child => child.getBoundingClientRect().width > 0);
      return {
        navbar: element.classList.contains('topbar'),
        padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft],
        gap: css.gap,
        contained: children.every(child => {
          const item = child.getBoundingClientRect();
          return item.left >= box.left + 12 && item.right <= box.right - 12
            && item.top >= box.top + 6 && item.bottom <= box.bottom - 6;
        }),
      };
    }));
    expect(bars).toHaveLength(5);
    for (const bar of bars) expect(bar).toEqual({ navbar: bar.navbar, padding: ['6px', '12px', '6px', '12px'], gap: bar.navbar ? '6px 24px' : '6px', contained: true });
    for (const selector of ['.editor-footer', '.output-footer', '.workspace-meta']) {
      await expect(page.locator(selector)).toHaveCSS('padding-left', '12px');
      await expect(page.locator(selector)).toHaveCSS('padding-right', '12px');
    }
  }
});

test('all theme controls live in a full workspace-width navbar with space after the brand', async ({ page }) => {
  await page.goto('./');
  for (const width of [1440, 1000, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.topbar #editor-theme')).toHaveCount(1);
    await expect(page.locator('.filebar #editor-theme')).toHaveCount(0);
    const bounds = await page.evaluate(() => {
      const nav = document.querySelector('.topbar')!.getBoundingClientRect();
      const workspace = document.querySelector('.workspace')!.getBoundingClientRect();
      return { left: nav.left - workspace.left, width: nav.width - workspace.width };
    });
    expect(bounds.left).toBeCloseTo(0, 1);
    expect(bounds.width).toBeCloseTo(0, 1);
  }
});

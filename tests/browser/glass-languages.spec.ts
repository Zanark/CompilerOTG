import { test, expect, type Page } from '@playwright/test';

async function pixel(page: Page, selector: string) {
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
  }, { bytes: [...screenshot], x: Math.floor(box.x + box.width - 45), y: Math.floor(box.y + box.height / 2) });
}

test('large self-hosted language logos follow all selections, reload and mobile layout', async ({ page }) => {
  await page.goto('./');
  const logo = page.locator('#language-logo');
  const selector = page.getByLabel('Programming language', { exact: true });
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
    expect(geometry).toEqual({ width: 52, height: 52, before: true });
  }
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeDisabled();
  await page.reload();
  await expect(selector).toHaveValue('java');
  await expect(logo).toHaveAttribute('src', './languages/java.svg');
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(logo).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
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

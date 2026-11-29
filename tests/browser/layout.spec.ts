import { test, expect, type Page } from '@playwright/test';

async function size(page: Page, selector: string, dimension: 'width' | 'height') {
  return page.locator(selector).evaluate((element, dimension) => element.getBoundingClientRect()[dimension], dimension);
}
async function drag(page: Page, selector: string, x: number, y: number) {
  const handle = page.locator(selector);
  await handle.scrollIntoViewIfNeeded();
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + x, box.y + box.height / 2 + y, { steps: 8 });
  await page.mouse.up();
}

test('theme selector follows the Console frame edge through resizing, library toggles and wide layouts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./');
  const alignment = () => page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    return {
      theme: Math.abs(box('#editor-theme').left - box('.io-column').left),
      library: Math.abs(box('#dsa').right - box('#editor-pane').right),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  async function aligned() {
    await expect.poll(async () => (await alignment()).theme).toBeLessThan(1);
    await expect.poll(async () => (await alignment()).library).toBeLessThan(1);
    expect((await alignment()).overflow).toBe(false);
  }
  await aligned();
  await drag(page, '#column-resizer', -100, 0);
  await aligned();
  await page.locator('#column-resizer').focus();
  await page.keyboard.press('ArrowRight');
  await aligned();
  await page.reload();
  await aligned();
  for (const width of [1600, 2560, 1920, 1024, 701, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await aligned();
  }
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.locator('#dsa').click();
  await aligned();
  await drag(page, '#column-resizer', 60, 0);
  await aligned();
  await page.locator('#dsa-close').click();
  await aligned();
  for (const width of [700, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('#editor-theme')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('real divider drags resize editor, console, debugger, input and height without editing saved programs', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./');
  await page.getByLabel('Standard input supplied before execution', { exact: true }).fill('preserve input\n');
  await expect(page.locator('#save-state')).toHaveText('Saved on this device');
  const documents = await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents);
  const width = await size(page, '#editor-pane', 'width');
  await drag(page, '#column-resizer', -100, 0);
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(width - 100, 0);
  await page.locator('#debugger-panel summary').click();
  await expect(page.locator('#debug-resizer')).toBeVisible();
  const debug = await size(page, '#debugger-panel', 'height');
  const console = await size(page, '#console-pane', 'height');
  await drag(page, '#debug-resizer', 0, -40);
  await expect.poll(() => size(page, '#debugger-panel', 'height')).toBeCloseTo(debug + 40, 0);
  await expect.poll(() => size(page, '#console-pane', 'height')).toBeCloseTo(console - 40, 0);
  const input = await size(page, '#input-pane', 'height');
  await drag(page, '#input-resizer', 0, 30);
  await expect.poll(() => size(page, '#input-pane', 'height')).toBeCloseTo(input - 30, 0);
  await expect.poll(() => size(page, '#debugger-panel', 'height')).toBeCloseTo(debug + 70, 0);
  const editor = await size(page, '#editor', 'height');
  await drag(page, '#height-resizer', 0, 80);
  await expect.poll(() => size(page, '#editor', 'height')).toBeCloseTo(editor + 80, 0);
  const saved = await page.evaluate(() => localStorage.getItem('cotg.layout.v1'));
  await page.reload();
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(width - 100, 0);
  await expect.poll(() => size(page, '#editor', 'height')).toBeCloseTo(editor + 80, 0);
  expect(await page.evaluate(() => localStorage.getItem('cotg.layout.v1'))).toBe(saved);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents)).toEqual(documents);
  await page.getByLabel('Programming language', { exact: true }).selectOption('python');
  await expect(page.locator('#debug-resizer')).toBeHidden();
  await expect(page.locator('#input-resizer')).toBeVisible();
});

test('separators support keyboard limits, reset and real touch resizing on a narrow screen', async ({ page, context }) => {
  await page.goto('./');
  const columns = page.locator('#column-resizer');
  const original = await size(page, '#editor-pane', 'width');
  await columns.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(original - 16, 0);
  await page.keyboard.press('Home');
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(260, 0);
  expect(await page.locator('.toolbar').evaluate(bar => {
    const bounds = bar.getBoundingClientRect();
    return [...bar.querySelectorAll('button, select, img')].every(item => {
      const box = item.getBoundingClientRect();
      return box.left >= bounds.left && box.right <= bounds.right;
    });
  })).toBe(true);
  await columns.dblclick();
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(original, 0);
  const handle = (await columns.boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + 20);
  await page.mouse.down();
  await page.mouse.move(handle.x - 60, handle.y + 20);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect.poll(() => size(page, '#editor-pane', 'width')).toBeCloseTo(original, 0);
  await expect(page.locator('body')).not.toHaveClass(/resizing/);
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(columns).toHaveAttribute('aria-orientation', 'horizontal');
  await columns.scrollIntoViewIfNeeded();
  const box = (await columns.boundingBox())!;
  const editor = await size(page, '#editor', 'height');
  const session = await context.newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 50 }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => size(page, '#editor', 'height')).toBeCloseTo(editor + 50, 0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('body')).not.toHaveClass(/resizing/);
  await session.detach();
});

test('invalid layout and blocked layout storage are explicit and never replace saved code', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cotg.layout.v1', '{"version":1,"columns":null}');
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'cotg.layout.v1') throw new DOMException('Layout storage blocked', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.goto('./');
  await expect(page.locator('#notice')).toContainText('Saved layout could not be loaded');
  await page.locator('#column-resizer').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#notice')).toContainText('Layout changes are session-only');
  expect(await page.evaluate(() => localStorage.getItem('cotg.layout.v1'))).toBe('{"version":1,"columns":null}');
  await expect(page.getByRole('textbox', { name: 'Editor content', exact: true })).toBeVisible();
});

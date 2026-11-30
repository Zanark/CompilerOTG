import { test, expect, type Page } from '@playwright/test';

async function openTool(page: Page, name: string) {
  await page.getByRole('button', { name: 'Workspace tools', exact: true }).click();
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  while (!await page.locator('#practice-launchers').getByRole('button', { name, exact: true }).isVisible()) {
    await page.locator('#practice-tools-next').click();
  }
  await page.locator('#practice-launchers').getByRole('button', { name, exact: true }).click();
  await expect(page.locator('#practice-dialog')).toBeVisible();
}
async function tool(page: Page, id: string) {
  await page.locator('#practice-tool').selectOption(id);
}

test('seeded input is reproducible and only replaces stdin after explicit action and confirmation', async ({ page }) => {
  await page.goto('./');
  await page.locator('#stdin').fill('keep this input');
  await openTool(page, 'Seeded input generator');
  await page.locator('#practice-run').click();
  const generated = await page.locator('#practice-output').inputValue();
  await expect(page.locator('#stdin')).toHaveValue('keep this input');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue(generated);
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#practice-use').click();
  await expect(page.locator('#practice-status')).toContainText('cancelled');
  await expect(page.locator('#stdin')).toHaveValue('keep this input');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#practice-use').click();
  await expect(page.locator('#stdin')).toHaveValue(generated);
  await page.locator('#practice-close').click();
  await page.reload();
  await expect(page.locator('#stdin')).toHaveValue(generated);
});

test('native literals honor active language and preserve the program on invalid or unsupported data', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Programming language', { exact: true }).selectOption('python');
  await openTool(page, 'Native sample literals');
  await page.locator('#practice-json').fill('[true, null, "hello"]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue('[True, None, "hello"]');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-json').fill('{"x":');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toHaveClass('failed');
  await page.locator('#practice-close').click();
  await page.getByLabel('Programming language', { exact: true }).selectOption('lua');
  await openTool(page, 'Native sample literals');
  await page.locator('#practice-json').fill('[null]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('lossless JSON null');
});

test('trace explorer steps through independent binary-search and BFS states and rejects invalid assumptions', async ({ page }) => {
  await page.goto('./');
  await openTool(page, 'Algorithm trace explorer');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue(/"middle"/);
  await page.locator('#practice-step-last').click();
  await expect(page.locator('#practice-output')).toHaveValue(/"index": 1/);
  await page.locator('#practice-step-first').click();
  await expect(page.locator('#practice-output')).toHaveValue(/"high": 4/);
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-trace-data').fill('[2, 1]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('ascending');
  await page.locator('#practice-algorithm').selectOption('bfs');
  await page.locator('#practice-trace-data').fill('[[1],[0],[]]');
  await page.locator('#practice-target').fill('0');
  await page.locator('#practice-run').click();
  await page.locator('#practice-step-last').click();
  await expect(page.locator('#practice-output')).toHaveValue(/0,\n\s+1,\n\s+-1/);
});

test('decision guide navigates to a shipped helper and comparison explains real contract differences', async ({ page }) => {
  await page.goto('./');
  await openTool(page, 'DSA pattern decision guide');
  await page.locator('#practice-goal').selectOption('path');
  await page.locator('#practice-condition').selectOption('negative');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue(/Do not apply Dijkstra/);
  await expect(page.locator('#practice-open-dsa')).toBeHidden();
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-condition').selectOption('unit');
  await page.locator('#practice-run').click();
  await page.locator('#practice-open-dsa').click();
  await expect(page.locator('#dsa-title')).toHaveText('Breadth-first search');
  await expect(page.locator('#dsa-helper')).toHaveValue(/cotg_bfs/);
  await page.locator('#dsa-close').click();
  await openTool(page, 'Compare DSA contracts');
  await page.locator('#practice-first').selectOption('bfs');
  await page.locator('#practice-second').selectOption('dijkstra');
  await page.locator('#practice-dimension').selectOption('complexity');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue(/O\(V \+ E\)/);
  await expect(page.locator('#practice-output')).toHaveValue(/V squared/);
});

test('regex playground returns groups and zero-width matches, rejects syntax and terminates pathological patterns', async ({ page }) => {
  await page.goto('./');
  await openTool(page, 'Regex playground');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('2 match(es)');
  await expect(page.locator('#practice-output')).toHaveValue(/"hello"/);
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-pattern').fill('(?=.)');
  await page.locator('#practice-regex-text').fill('abc');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('3 match(es)');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-pattern').fill('[');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Regex failed');
  await page.locator('#practice-pattern').fill('^(a+)+$');
  await page.locator('#practice-regex-text').fill('a'.repeat(200) + '!');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-cancel')).toBeVisible();
  expect(await page.evaluate(() => 2 + 2)).toBe(4);
  await expect(page.locator('#practice-status')).toContainText('timed out');
  await page.locator('#practice-run').click();
  await page.locator('#practice-cancel').click();
  await expect(page.locator('#practice-status')).toContainText('Cancelled');
  await page.keyboard.press('Escape');
  await expect(page.locator('#practice-dialog')).toBeHidden();
});

test('practice controls fit narrow and short viewports, keyboard tabs work and the palette finds tools', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill('Seeded input generator');
  await page.keyboard.press('Enter');
  await expect(page.locator('#practice-dialog')).toBeVisible();
  for (const viewport of [{ width: 320, height: 568 }, { width: 900, height: 420 }]) {
    await page.setViewportSize(viewport);
    for (const id of ['cases', 'benchmark', 'generator', 'literals', 'trace', 'guide', 'compare', 'regex', 'snippets', 'quick-access']) {
      await tool(page, id);
      expect(await page.locator('#practice-dialog').evaluate(dialog => {
        const bounds = dialog.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight
          && dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight;
      }), `${id} must fit ${viewport.width}x${viewport.height}`).toBe(true);
    }
  }
  await page.locator('#practice-tab-configure').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#practice-tab-results')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(page.locator('#practice-tab-configure')).toBeFocused();
  await page.locator('#practice-close').click();
  for (const viewport of [{ width: 320, height: 568 }, { width: 900, height: 420 }]) {
    await page.setViewportSize(viewport);
    await page.locator('#workbench').click();
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    while (await page.locator('#practice-tools-prev').isEnabled()) await page.locator('#practice-tools-prev').click();
    for (;;) {
      expect(await page.locator('#workbench-dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight)).toBe(true);
      if (await page.locator('#practice-tools-next').isDisabled()) break;
      await page.locator('#practice-tools-next').click();
    }
    await page.keyboard.press('Escape');
  }
});

test('personal snippets save only on request, persist exact fragments, copy all pages and insert as one Undo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  const source = '// useful fragment\n'.repeat(80) + 'console.log(42);\n';
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText(source);
  await openTool(page, 'Personal snippet shelf');
  expect(await page.evaluate(() => localStorage.getItem('cotg.snippets.v1'))).toBeNull();
  await page.locator('#practice-snippet-name').fill('Answer');
  await page.locator('#practice-snippet-save').click();
  await expect(page.locator('#practice-status')).toContainText('Fragment saved');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-page-next')).toBeEnabled();
  await page.locator('#practice-copy').click();
  // Windows clipboard text uses CRLF even when the editor fragment uses LF.
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(source);
  await page.locator('#practice-close').click();
  await page.reload();
  await openTool(page, 'Personal snippet shelf');
  await expect(page.locator('#practice-snippet-list option')).toHaveText('Answer / JavaScript');
  await page.locator('#practice-snippet-search').fill('absent');
  await expect(page.locator('#practice-snippet-list option')).toHaveText('No matching snippets');
  await expect(page.locator('#practice-snippet-insert')).toBeDisabled();
  await page.locator('#practice-snippet-search').fill('javascript');
  await page.locator('#practice-snippet-insert').click();
  await expect(page.locator('#practice-dialog')).toBeHidden();
  const savedSource = () => page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.javascript.source as string);
  await expect.poll(async () => ((await savedSource()).match(/console.log\(42\)/g) ?? []).length).toBe(2);
  await page.keyboard.press('Control+z');
  await expect.poll(savedSource).toBe(source);
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }]) {
  test(`DSA pin icon stays centered and aligned in both states at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    const originalTheme = await page.locator('#editor-theme').inputValue();
    for (const theme of [originalTheme, 'plum-light']) {
      await page.locator('#editor-theme').selectOption(theme);
      if (await page.locator('#dsa-panel').isHidden()) await page.locator('#dsa').click();
      await page.locator('#dsa-tab-helper').click();
      for (const pinned of [false, true]) {
        const pin = page.locator('#dsa-pin');
        await expect(pin).toHaveAttribute('aria-pressed', String(pinned));
        await expect(pin).toHaveAccessibleName(pinned ? 'Unpin building block' : 'Pin building block');
        await expect(pin).toHaveText('');
        await expect(pin.locator('svg')).toHaveCount(1);
        const geometry = await pin.evaluate(button => {
          const a = button.getBoundingClientRect(), b = button.querySelector('svg')!.getBoundingClientRect();
          const help = document.getElementById('dsa-simple')!.getBoundingClientRect();
          const row = button.parentElement!.getBoundingClientRect();
          return {
            size: [a.width, a.height],
            center: [Math.abs((a.left + a.right - b.left - b.right) / 2), Math.abs((a.top + a.bottom - b.top - b.bottom) / 2)],
            aligned: Math.abs((a.top + a.bottom - help.top - help.bottom) / 2),
            inside: a.left >= row.left && a.right <= row.right && b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom,
            fill: getComputedStyle(button.querySelector('svg')!).fill,
          };
        });
        expect(geometry.size).toEqual([28, 28]);
        expect(geometry.center.every(offset => offset <= 1)).toBe(true);
        expect(geometry.aligned).toBeLessThanOrEqual(1);
        expect(geometry.inside).toBe(true);
        expect(geometry.fill === 'none').toBe(!pinned);
        await pin.click();
      }
    }
  });
}

test('DSA pins and recents persist, navigate to the correct block and never enable Java execution', async ({ page }) => {
  await page.goto('./');
  await page.locator('#dsa').click(); await page.locator('#dsa-tab-helper').click(); await page.locator('#dsa-pin').click();
  await expect(page.locator('#dsa-pin')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#dsa-tab-browse').click(); await page.locator('#dsa-search').fill('breadth');
  await page.locator('#dsa-results').getByRole('button', { name: 'Breadth-first search', exact: true }).click();
  await page.locator('#dsa-pin').click(); await page.locator('#dsa-close').click();
  await page.reload();
  await openTool(page, 'DSA quick access');
  expect(await page.locator('#practice-collection-list option').count()).toBe(2);
  await page.locator('#practice-collection').selectOption('recent');
  await expect(page.locator('#practice-collection-list option').first()).toHaveAttribute('value', 'bfs');
  await page.locator('#practice-collection-list').selectOption('bfs');
  await page.locator('#practice-collection-open').click();
  await expect(page.locator('#dsa-title')).toHaveText('Breadth-first search');
  await page.locator('#dsa-close').click();
  await page.getByLabel('Programming language', { exact: true }).selectOption('java');
  await openTool(page, 'DSA quick access');
  await page.locator('#practice-collection').selectOption('recent');
  await page.locator('#practice-collection-open').click();
  await expect(page.locator('#run')).toBeDisabled();
  await expect(page.locator('#dsa-target')).toContainText('Java');
});

test('unreadable snippet and DSA preferences are protected until explicit reset', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cotg.snippets.v1', '{"version":999}');
    localStorage.setItem('cotg.dsa-collection.v1', '{"version":999}');
  });
  await page.goto('./');
  await openTool(page, 'Personal snippet shelf');
  await page.locator('#practice-snippet-name').fill('Safe');
  await page.locator('#practice-snippet-save').click();
  await expect(page.locator('#practice-status')).toContainText('protected');
  expect(await page.evaluate(() => localStorage.getItem('cotg.snippets.v1'))).toBe('{"version":999}');
  page.once('dialog', dialog => dialog.accept()); await page.locator('#practice-snippet-clear').click();
  await page.locator('#practice-snippet-save').click();
  await expect(page.locator('#practice-status')).toContainText('Fragment saved');
  await tool(page, 'quick-access');
  expect(await page.evaluate(() => localStorage.getItem('cotg.dsa-collection.v1'))).toBe('{"version":999}');
  page.once('dialog', dialog => dialog.accept()); await page.locator('#practice-collection-clear').click();
  await page.locator('#practice-close').click();
  await page.locator('#dsa').click(); await page.locator('#dsa-tab-helper').click(); await page.locator('#dsa-pin').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.dsa-collection.v1')!).favorites)).toEqual(['frequency']);
});

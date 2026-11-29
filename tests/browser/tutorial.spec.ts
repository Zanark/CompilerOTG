import { test, expect, type Page } from '@playwright/test';
import { tutorialSteps } from '../../src/tutorial.ts';

async function start(page: Page) {
  await page.locator('#help').click();
  await expect(page.locator('#help-dialog details')).not.toHaveAttribute('open');
  await page.locator('#start-tutorial').click();
  await expect(page.locator('#tutorial-dialog')).toBeVisible();
}
async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}
for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }, { width: 900, height: 420 }]) {
  test(`every tutorial step spotlights a visible target without overlapping or scrolling at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    const scroll = await page.evaluate(() => [scrollX, scrollY]);
    await expect(page.locator('#tutorial-dialog')).not.toBeVisible();
    await start(page);
    const total = Number((await page.locator('#tutorial-progress').innerText()).match(/^Step \d+ \/ (\d+)/)![1]);
    expect(total).toBeGreaterThan(40);
    const tools = new Set<string>();
    for (let index = 0; index < total; index++) {
      await expect(page.locator('#tutorial-dialog')).toHaveAttribute('data-step', String(index));
      let detail = 0;
      const paragraphs: string[] = [];
      do {
        expect(detail++).toBeLessThan(12);
        await settle(page);
        const state = await page.evaluate(() => {
          const card = document.getElementById('tutorial-card')!, spotlight = document.getElementById('tutorial-spotlight')!;
          const a = card.getBoundingClientRect(), b = spotlight.getBoundingClientRect();
          const launcher = document.querySelector<HTMLElement>('.tutorial-tool-preview[open] [data-practice-tool]:not([hidden])');
          return {
            title: document.getElementById('tutorial-title')!.textContent,
            card: { x: a.x, y: a.y, right: a.right, bottom: a.bottom },
            spotlight: { x: b.x, y: b.y, right: b.right, bottom: b.bottom },
            overlap: Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)),
            overflow: card.scrollHeight > card.clientHeight || card.scrollWidth > card.clientWidth,
            dialogOverflow: document.getElementById('tutorial-dialog')!.scrollHeight > innerHeight,
            scroll: [scrollX, scrollY],
            tool: launcher?.dataset.practiceTool,
          };
        });
        const message = `${index}: ${state.title} ${JSON.stringify(state)}`;
        expect(state.card.x, message).toBeGreaterThanOrEqual(0);
        expect(state.card.y, message).toBeGreaterThanOrEqual(0);
        expect(state.card.right, message).toBeLessThanOrEqual(viewport.width);
        expect(state.card.bottom, message).toBeLessThanOrEqual(viewport.height);
        expect(state.spotlight.right - state.spotlight.x, message).toBeGreaterThan(0);
        expect(state.spotlight.bottom - state.spotlight.y, message).toBeGreaterThan(0);
        expect(state.overlap, message).toBe(0);
        expect(state.overflow, message).toBe(false);
        expect(state.dialogOverflow, message).toBe(false);
        expect(state.scroll, message).toEqual(scroll);
        if (state.tool) tools.add(state.tool);
        paragraphs.push(await page.locator('#tutorial-text').innerText());
        await page.locator('#tutorial-next').click();
      } while (await page.locator('#tutorial-dialog').isVisible() && await page.locator('#tutorial-dialog').getAttribute('data-step') === String(index));
      expect(paragraphs.join(' ')).toBe(tutorialSteps[index].text);
    }
    expect(tools.size).toBe(30);
    await expect(page.locator('#tutorial-dialog')).not.toBeVisible();
    await expect(page.locator('#workbench-dialog')).not.toBeVisible();
    await expect(page.locator('#help')).toBeFocused();
    await expect(page.locator('iframe')).toHaveCount(0);
  });
}

test('tutorial chapters, keyboard, Escape and replay preserve source, local stores and pre-tour layout', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText('console.log("keep my code");');
  await page.locator('#stdin').fill('keep my input');
  await page.locator('#toggle-breakpoint').click();
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => ({
    storage: Object.fromEntries(Object.entries(localStorage)),
    view: document.body.dataset.workspaceView, io: document.body.dataset.ioView,
    library: document.getElementById('dsa-panel')!.hidden,
    debugger: (document.getElementById('debugger-panel') as HTMLDetailsElement).open,
  }));
  await start(page);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tutorial-title')).toHaveText('Choose a language');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#tutorial-dialog')).toHaveAttribute('data-step', '0');
  await page.locator('#tutorial-chapter').selectOption('Everyday developer tools');
  await expect(page.locator('#tutorial-title')).toHaveText('Copy code with a safe Markdown fence');
  await page.keyboard.press('Control+Shift+P');
  await expect(page.locator('#command-dialog')).not.toBeVisible();
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('iframe')).toHaveCount(0);
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.getElementById('tutorial-card')!.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#tutorial-dialog')).not.toBeVisible();
  const after = await page.evaluate(() => ({
    storage: Object.fromEntries(Object.entries(localStorage)),
    view: document.body.dataset.workspaceView, io: document.body.dataset.ioView,
    library: document.getElementById('dsa-panel')!.hidden,
    debugger: (document.getElementById('debugger-panel') as HTMLDetailsElement).open,
  }));
  expect(after).toEqual(before);
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill('Guided tutorial'); await page.keyboard.press('Enter');
  await expect(page.locator('#tutorial-dialog')).toHaveAttribute('data-step', '0');
  await page.locator('#tutorial-close').click();
  await expect(page.locator('#help')).toBeFocused();
  await page.locator('#workbench').click();
  await page.locator('[data-section="practice"]').click();
  await page.locator('[data-practice-tool="cases"]').click();
  await expect(page.locator('#practice-dialog')).toBeVisible();
});

test('starting the tutorial during a real run refuses takeover without cancelling that program', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText('while (true) {}');
  await page.locator('#run').click();
  await expect(page.locator('#stop')).toBeEnabled();
  await page.locator('#help').click(); await page.locator('#start-tutorial').click();
  await expect(page.locator('#tutorial-dialog')).not.toBeVisible();
  await expect(page.locator('#notice-message')).toContainText('Finish execution');
  await expect(page.locator('#stop')).toBeEnabled();
  await page.locator('#close-help').click(); await page.locator('#stop').click();
  await expect(page.locator('#stop')).toBeDisabled();
});

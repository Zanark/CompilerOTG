import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
}
async function run(page: Page, output: string) {
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0', { timeout: 245_000 });
  await expect(page.getByLabel('Program output', { exact: true })).toContainText(output);
}

test('same-language and mixed-language tabs retain independent code/input/breakpoints through run, reload and import', async ({ page }) => {
  await page.goto('./');
  const tabs = page.getByRole('tab');
  const language = page.getByLabel('Programming language', { exact: true });
  const stdin = page.getByLabel('Standard input supplied before execution', { exact: true });
  await source(page, 'var first = 11;\nconsole.log(first);');
  await stdin.fill('first\n');
  await page.keyboard.press('Escape');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await source(page, 'var second = 22;\nconsole.log(second);');
  await stdin.fill('second\n');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await language.selectOption('python');
  await source(page, 'print("third:", input())');
  await stdin.fill('independent\n');
  await run(page, 'third: independent');
  await tabs.nth(1).click();
  await expect(language).toHaveValue('javascript');
  await expect(stdin).toHaveValue('second\n');
  await expect(page.locator('.view-lines')).toContainText('var second = 22');
  await expect(page.locator('#breakpoint-list button')).toHaveCount(0);
  await run(page, '22');
  await tabs.first().click();
  await expect(stdin).toHaveValue('first\n');
  await expect(page.locator('#breakpoint-list button')).toHaveAttribute('aria-label', 'Remove breakpoint at line 2');
  await run(page, '11');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project', exact: true }).click();
  const exported = await (await download).path();
  await page.reload();
  await expect(tabs).toHaveCount(3);
  await tabs.nth(2).click();
  await expect(language).toHaveValue('python');
  await expect(stdin).toHaveValue('independent\n');
  await page.reload();
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(language).toHaveValue('python');
  await source(page, 'print("replace me")');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(exported!);
  await expect(tabs).toHaveCount(3);
  await tabs.nth(2).click();
  await expect(page.locator('.view-lines')).toContainText('third:');
  await expect(stdin).toHaveValue('independent\n');
});

test('tab models keep their own formatting undo/cursor state and debugging locks tab changes', async ({ page }) => {
  await page.goto('./');
  const tabs = page.getByRole('tab');
  await source(page, 'var count = 6;\ncount *= 7;\nconsole.log(count);');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  const original = 'const result={value:22};';
  await source(page, original);
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#code-status')).toHaveText('Formatted');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyZ');
  await expect(page.locator('.view-lines')).toHaveText(original);
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowRight');
  await tabs.first().click();
  await expect(page.locator('.view-lines')).toContainText('var count = 6');
  await tabs.nth(1).click();
  await expect(page.locator('#cursor')).toHaveText('Ln 1, Col 2');
  await tabs.first().click();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 2');
  await expect(page.getByRole('button', { name: 'New code tab', exact: true })).toBeDisabled();
  for (const tab of await tabs.all()) await expect(tab).toBeDisabled();
  await expect(page.getByLabel('Programming language', { exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output', { exact: true })).toContainText('42');
  await expect(tabs.nth(1)).toBeEnabled();
  await tabs.nth(1).click();
  await expect(page.locator('.view-lines')).toHaveText(original);
});

test('late diagnostics belong to the originating tab and closing edited tabs requires consent', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/runtimes/wasi/*.wasm', async route => { await gate; await route.continue(); });
  await page.goto('./');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await source(page, 'const first = 1;\nthrow new Error("origin failure");');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  try {
    await page.getByRole('button', { name: 'New code tab', exact: true }).click();
    await source(page, 'console.log("second safe");');
    await expect(page.getByRole('button', { name: 'Close tab 2', exact: true })).toBeDisabled();
  } finally { release(); }
  await expect(page.locator('#run-state')).toHaveClass(/\bfailed\b/, { timeout: 245_000 });
  await expect(page.getByLabel('Program output', { exact: true })).toContainText('origin failure');
  await expect(page.locator('#code-status')).toBeEmpty();
  await page.getByRole('tab').nth(1).click();
  await expect(page.locator('#code-status')).toHaveText('Error at line 2');
  await page.getByRole('tab').nth(2).click();
  await expect(page.locator('#code-status')).toBeEmpty();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Close tab 3', exact: true }).click();
  await expect(page.getByRole('tab')).toHaveCount(3);
  await expect(page.locator('.view-lines')).toContainText('second safe');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Close tab 3', exact: true }).click();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await expect(page.locator('.view-lines')).toContainText('origin failure');
});

test('standalone TypeScript completions stay isolated; tab navigation and overflow work at 320px', async ({ page }) => {
  await page.goto('./');
  const language = page.getByLabel('Programming language', { exact: true });
  await language.selectOption('typescript');
  await source(page, 'const settings = { firstOnly: 1 };');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await source(page, 'const settings = { secondOnly: 2 };\nsettings.');
  await page.keyboard.press('Control+Space');
  await expect(page.locator('.suggest-widget.visible')).toContainText('secondOnly');
  await expect(page.locator('.suggest-widget.visible')).not.toContainText('firstOnly');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 320, height: 844 });
  for (let index = 0; index < 5; index++) await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('#code-tabs').evaluate(strip => strip.scrollWidth > strip.clientWidth)).toBe(true);
  await page.getByRole('tab').last().focus();
  await page.keyboard.press('Home');
  await expect(page.getByRole('tab').first()).toBeFocused();
  await expect(page.getByRole('tab').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab').last()).toBeFocused();
  await expect(page.getByRole('tab').last()).toHaveAttribute('aria-selected', 'true');
});

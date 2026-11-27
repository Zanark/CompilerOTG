import { test, expect, type Page } from '@playwright/test';

async function setSource(page: Page, source: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(source);
}
async function run(page: Page, language: string, source: string, input = '') {
  await page.getByLabel('Programming language').selectOption(language);
  await setSource(page, source);
  await page.getByLabel('Standard input supplied before execution').fill(input);
  await page.getByRole('button', { name: /Run code/ }).click();
  await expect(page.getByRole('button', { name: /Run code/ })).toBeEnabled({ timeout: 245_000 });
}
test('workspace edits/input/theme survive switching and reload; completion is real', async ({ page }, testInfo) => {
  await page.goto('./');
  await page.screenshot({ path: testInfo.outputPath('desktop-dark.png'), fullPage: true });
  await expect(page.getByText('Semantic IntelliSense', { exact: true })).toBeVisible();
  await setSource(page, 'const message = "saved";\nconsole.log(message);\n');
  await page.getByLabel('Standard input supplied before execution').fill('saved input');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await page.getByLabel('Programming language').selectOption('python');
  await expect(page.getByText('Snippets + word suggestions', { exact: true })).toBeVisible();
  await page.getByLabel('Programming language').selectOption('javascript');
  await expect(page.getByLabel('Standard input supplied before execution')).toHaveValue('saved input');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('desktop-light.png'), fullPage: true });
  await expect(page.locator('.view-lines')).toContainText('saved');
  await setSource(page, 'console.lo');
  await page.keyboard.press('Control+Space');
  await expect(page.locator('.suggest-widget.visible')).toBeVisible();
  await expect(page.locator('.suggest-widget')).toContainText('log');
});

for (const [language, source, input, output] of [
  ['javascript', 'console.log("JS:", prompt());', 'world\n', 'JS: world'],
  ['typescript', 'const count: number = 6; console.log("TS:", count * 7);', '', 'TS: 42'],
  ['python', 'name = input()\nprint("Python:", name)\n', 'world\n', 'Python: world'],
  ['c', '#include <stdio.h>\nint main(void){int n; scanf("%d",&n); printf("C: %d\\n", n*7);return 0;}', '6\n', 'C: 42'],
  ['cpp', '#include <iostream>\nint main(){int n; std::cin >> n; std::cout << "CPP: " << n*7 << std::endl;}', '6\n', 'CPP: 42'],
  ['csharp', 'using System;\nConsole.WriteLine("CSharp: " + Console.ReadLine());', 'world\n', 'CSharp: world'],
]) {
  test(`${language}: actual browser execution and input`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('./');
    await run(page, language, source, input);
    await expect(page.getByLabel('Program output')).toContainText(output);
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    expect(errors).toEqual([]);
    await expect(page.locator('iframe')).toHaveCount(0);
  });
}
test('Java is explicitly editor-only and cannot launch an unverified runtime', async ({ page }) => {
  const external: string[] = [];
  page.on('request', request => { if (request.url().includes('leaningtech.com')) external.push(request.url()); });
  await page.goto('./');
  await page.getByLabel('Programming language').selectOption('java');
  await expect(page.getByRole('button', { name: /Run code/ })).toBeDisabled();
  await expect(page.locator('#run-state')).toContainText('Java execution unavailable');
  await setSource(page, 'public class Main {}');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('#notice')).toContainText('Java execution is unavailable');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(external).toEqual([]);
});
for (const language of ['javascript', 'csharp']) {
test(`${language}: Stop interrupts an infinite program; the next run works`, async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Programming language').selectOption(language);
  await setSource(page, 'while (true) {}');
  await page.getByRole('button', { name: /Run code/ }).click();
  await expect(page.locator('#run-state')).toHaveText('Running on your device…', { timeout: 120_000 });
  await page.getByRole('button', { name: /Stop/ }).click();
  await expect(page.locator('#run-state')).toHaveText('Stopped');
  await run(page, language, language === 'csharp' ? 'System.Console.WriteLine("recovered");' : 'console.log("recovered");');
  await expect(page.getByLabel('Program output')).toContainText('recovered');
});
}
test('UTF-8 input survives split reads; async C# entry points finish', async ({ page }) => {
  await page.goto('./');
  await run(page, 'python', 'value = input()\nprint(len(value), ord(value[-1]))', 'a'.repeat(4095) + '\u{1f600}\n');
  await expect(page.getByLabel('Program output')).toContainText('4096 128512');
  await run(page, 'csharp', 'using System;\nusing System.Threading.Tasks;\nawait Task.Delay(1);\nConsole.WriteLine("async: " + Console.ReadLine());', 'caf\u00e9\n');
  await expect(page.getByLabel('Program output')).toContainText('async: caf\u00e9');
});
test('automatic timeout and output limits dispose the runtime and allow recovery', async ({ page }) => {
  await page.goto('./');
  await run(page, 'javascript', 'while (true) {}');
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('15 seconds');
  await run(page, 'javascript', 'for (let i=0;i<10000;i++) console.log("0123456789");');
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  expect((await page.getByLabel('Program output').innerText()).length).toBeLessThanOrEqual(64_000);
  await expect(page.locator('iframe')).toHaveCount(0);
  await run(page, 'javascript', 'console.log("recovered");');
  await expect(page.getByLabel('Program output')).toContainText('recovered');
});
test('portable projects round-trip; invalid imports preserve edits', async ({ page }) => {
  await page.goto('./');
  await setSource(page, 'console.log("portable");');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export project/ }).click();
  const file = await (await download).path();
  expect(file).not.toBeNull();
  await setSource(page, 'console.log("replace");');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(file!);
  await expect(page.locator('.view-lines')).toContainText('portable');
  await page.locator('#project-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.locator('#notice')).toContainText('Import failed');
  await expect(page.locator('.view-lines')).toContainText('portable');
});
test('unavailable browser storage warns rather than silently losing edits', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage blocked', 'SecurityError'); };
  });
  await page.goto('./');
  await setSource(page, 'console.log("unsaved");');
  await expect(page.locator('#notice')).toContainText('Browser storage failed');
  await expect(page.locator('#save-state')).toContainText('Save failed');
});
test('compiler diagnostics and unavailable assets are failures, not success', async ({ page }) => {
  await page.goto('./');
  await run(page, 'c', 'this is not valid C;');
  await expect(page.getByLabel('Program output')).toContainText('error');
  await expect(page.locator('#run-state')).not.toHaveText('Exited with code 0');
  await page.route('**/runtimes/wasi/*.wasm', route => route.abort());
  await run(page, 'javascript', 'console.log("must not succeed")');
  await expect(page.locator('#run-state')).toHaveText('Run failed');
});
test('mobile layout fits and source is rendered as text in output', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await run(page, 'javascript', 'console.log("<img src=x onerror=alert(1)>")');
  await expect(page.getByLabel('Program output')).toContainText('<img');
  await expect(page.getByLabel('Program output').locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('mobile-dark.png'), fullPage: true });
});

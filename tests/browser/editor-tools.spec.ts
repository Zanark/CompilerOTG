import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
}
async function exportedSource(page: Page, language: string) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project', exact: true }).click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString()).documents[language].source as string;
}
test('icons are named, themes switch as a family and glass remains readable on mobile', async ({ page }, info) => {
  await page.goto('./');
  for (const id of ['reset', 'clear', 'format', 'copy', 'run', 'debug', 'stop', 'import', 'export', 'help']) {
    const button = page.locator(`#${id}`);
    expect(await button.innerText()).toBe('');
    expect(await button.getAttribute('aria-label')).toBeTruthy();
    expect(await button.getAttribute('title')).toBeTruthy();
    await expect(button.locator('svg')).toHaveCount(1);
  }
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#editor')).toHaveAttribute('data-code-theme', 'plum');
  await page.screenshot({ path: info.outputPath('glass-plum-dark.png'), fullPage: true });
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('#editor')).toHaveAttribute('data-code-theme', 'plum-light');
  const keyword = () => page.locator('.view-line').first().evaluate(element =>
    [...element.querySelectorAll('span')].filter(span => !span.children.length && span.textContent === 'const').map(span => getComputedStyle(span).color)[0]);
  await expect.poll(keyword).toBe('rgb(163, 68, 126)');
  await page.reload();
  await expect(page.getByLabel('Code editor theme', { exact: true })).toHaveValue('plum-light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
  await page.screenshot({ path: info.outputPath('glass-sakura-light.png'), fullPage: true });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('button', { name: 'Format code', exact: true })).toBeVisible();
  }
  await page.screenshot({ path: info.outputPath('glass-mobile.png'), fullPage: true });
});
test('real formatters cover every editor language, preserve strings and formatting is undoable', async ({ page }) => {
  await page.goto('./');
  for (const [language, code, expected] of [
    ['javascript', 'function hello(){const x="café";return x;}', '    const x = "café";'],
    ['typescript', 'const value:{name:string}={name:"café"};', 'name: string'],
    ['python', 'def hello( ):\n return "café"\n', '    return "café"'],
    ['c', 'int main(){return 0;}', '    return 0;'],
    ['cpp', 'int main(){return 0;}', '    return 0;'],
    ['csharp', 'class Hello{static string Hi(){return "café";}}', 'return "café";'],
    ['java', 'class Main{static String hi(){return "café";}}', 'return "café";'],
  ]) {
    await page.getByLabel('Programming language').selectOption(language);
    await source(page, code);
    const original = await exportedSource(page, language);
    await page.getByRole('button', { name: 'Format code', exact: true }).click();
    await expect(page.locator('#code-status')).toHaveText('Formatted', { timeout: 35_000 });
    const result = await exportedSource(page, language);
    expect(result).toContain(expected);
    expect(result.endsWith('\n')).toBe(true);
    await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
    await page.keyboard.press('Control+KeyZ');
    expect(await exportedSource(page, language)).toBe(original);
  }
});
test('copy places the whole formatted Unicode document on the real clipboard without editing it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  const code = 'const first="café";\nconst last={value:"🌊"};';
  await source(page, code);
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Shift+End');
  await page.getByRole('button', { name: 'Copy formatted code' }).click();
  await expect(page.locator('#code-status')).toHaveText('Copied formatted main.js');
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe('const first = "café";\nconst last = { value: "🌊" };\n');
  expect(await exportedSource(page, 'javascript')).toBe(code);
});
test('format and clipboard failures are explicit and preserve the original document', async ({ page }) => {
  await page.goto('./');
  const invalid = 'function {';
  await source(page, invalid);
  const original = await exportedSource(page, 'javascript');
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#notice')).toContainText('Format failed');
  expect(await exportedSource(page, 'javascript')).toBe(original);
  await source(page, 'console.log("preserved");');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { write: async () => { throw new DOMException('Denied', 'NotAllowedError'); } },
  }));
  await page.getByRole('button', { name: 'Copy formatted code' }).click();
  await expect(page.locator('#notice')).toContainText('Copy failed');
  await expect(page.locator('#code-status')).toHaveText('Copy failed');
  expect(await exportedSource(page, 'javascript')).toBe('console.log("preserved");');
});
test('late formatting never overwrites newer source and fullscreen preserves each pane', async ({ page }) => {
  await page.goto('./');
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/format-worker-*.js', async route => { await gate; await route.continue(); });
  await source(page, 'const old={x:1};');
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#code-status')).toContainText('Formatting');
  await source(page, 'const newer = "do not replace";');
  release();
  await expect(page.locator('#notice')).toContainText('Source changed');
  expect(await exportedSource(page, 'javascript')).toBe('const newer = "do not replace";');
  for (const name of ['editor', 'console']) {
    await page.getByRole('button', { name: `Enter ${name} fullscreen` }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe(`${name}-pane`);
    await expect(page.getByRole('button', { name: `Exit ${name} fullscreen` })).toBeVisible();
    await page.getByRole('button', { name: `Exit ${name} fullscreen` }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
  }
  await page.getByRole('button', { name: 'Enter editor fullscreen' }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('editor-pane');
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
  expect(await exportedSource(page, 'javascript')).toBe('const newer = "do not replace";');
});
test('unavailable and stalled formatter workers report failure without changing code', async ({ page }) => {
  await page.goto('./');
  await source(page, 'const untouched={value:1};');
  const original = await exportedSource(page, 'javascript');
  await page.route('**/assets/format-worker-*.js', route => route.abort());
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#notice')).toContainText('Format failed');
  expect(await exportedSource(page, 'javascript')).toBe(original);
  await page.unroute('**/assets/format-worker-*.js');
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/format-worker-*.js', async route => { await gate; await route.continue(); });
  await page.clock.install();
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#code-status')).toContainText('Formatting');
  await page.clock.fastForward(31_000);
  await expect(page.locator('#notice')).toContainText('exceeded 30 seconds');
  release();
  expect(await exportedSource(page, 'javascript')).toBe(original);
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeEnabled();
});
test('formatting moves an existing breakpoint with its statement and it still pauses there', async ({ page }) => {
  await page.goto('./');
  await source(page, 'function total(){const n=1;\nreturn n;\n}\nconsole.log(total());');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Format code', exact: true }).click();
  await expect(page.locator('#code-status')).toHaveText('Formatted');
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 3');
  await expect(page.locator('#variables')).toContainText('n1');
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
});
for (const [language, code, line] of [
  ['javascript', 'const value = 1;\nthrow new Error("located");', 2],
  ['javascript', 'const value = 1;\nconst broken = ;', 2],
  ['typescript', 'interface Item { n: number }\nconst value: Item = { n: 1 };\nthrow new Error("located");', 3],
  ['typescript', 'const first = 1;\nconst broken: = 3;', 2],
  ['python', 'value = 1\nprint(1 / 0)\n', 2],
  ['c', '#include <stdio.h>\nint main(void) {\n  missing();\n  return broken;\n}', 4],
  ['cpp', '#include <iostream>\nint main() {\n  return broken;\n}', 3],
  ['csharp', 'using System;\nConsole.WriteLine(missing);', 2],
  ['csharp', 'using System;\nthrow new Exception("located");', 2],
  ['csharp', 'using System;\nvoid Fail() {\n  var first = 1;\n  Console.WriteLine(first);\n  throw new Exception("nested location");\n}\nFail();', 5],
] as const) {
  test(`${language}: actual run diagnostics highlight original line ${line} (${code.includes('throw') ? 'runtime' : 'compiler/input'})`, async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Programming language').selectOption(language);
    await source(page, code);
    await page.getByRole('button', { name: 'Run code', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeEnabled({ timeout: 245_000 });
    await expect(page.locator('#code-status')).toContainText(`Error at line ${line}`);
    await expect(page.locator('.run-error-line')).not.toHaveCount(0);
    await page.getByLabel('Programming language').selectOption(language === 'python' ? 'javascript' : 'python');
    await expect(page.locator('#code-status')).toHaveText('');
    await page.getByLabel('Programming language').selectOption(language);
    await expect(page.locator('#code-status')).toContainText(`Error at line ${line}`);
    await source(page, 'changed');
    await expect(page.locator('.run-error-line')).toHaveCount(0);
  });
}
test('late run errors do not mark changed source and successful stderr does not fabricate a diagnostic', async ({ page }) => {
  await page.goto('./');
  await source(page, 'const end = Date.now() + 1500;\nwhile (Date.now() < end) {}\nthrow new Error("old source");');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Running on your device…');
  await source(page, 'console.error("/main.js:1: fake error");');
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeEnabled();
  await expect(page.locator('.run-error-line')).toHaveCount(0);
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output')).toHaveText('/main.js:1: fake error\n');
  await expect(page.locator('.run-error-line')).toHaveCount(0);
});

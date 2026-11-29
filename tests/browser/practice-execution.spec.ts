import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, language: string, text: string) {
  await page.locator('#language').selectOption(language);
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText(text);
}
async function open(page: Page, name: string) {
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill(name); await page.keyboard.press('Enter');
  await expect(page.locator('#practice-dialog')).toBeVisible();
}

for (const [language, code] of [
  ['javascript', 'console.log(Number(prompt()) * 2);'],
  ['typescript', 'const n: number = Number(prompt()); console.log(n * 2);'],
  ['python', 'print(int(input()) * 2)'],
  ['c', '#include <stdio.h>\nint main(void) { int n; scanf("%d", &n); printf("%d\\n", n*2); return 0; }'],
  ['cpp', '#include <iostream>\nint main() { int n; std::cin >> n; std::cout << n*2 << std::endl; }'],
  ['csharp', 'using System;\nConsole.WriteLine(int.Parse(Console.ReadLine()!) * 2);'],
  ['php', '<?php $input = fopen("php://input", "r"); echo ((int)trim(fgets($input)) * 2) . "\\n";'],
  ['lua', 'print(tonumber(io.read("*l")) * 2)'],
  ['sql', 'CREATE TABLE numbers(n INTEGER); INSERT INTO numbers VALUES(21); SELECT n*2 FROM numbers;'],
]) {
  test(`${language}: cases and benchmark execute sequentially through the actual provider without changing code or input`, async ({ page }) => {
    await page.goto('./'); await source(page, language, code);
    const stdin = language === 'sql' ? '' : '21\n';
    await page.locator('#stdin').fill(stdin);
    await open(page, 'Multi-case verification');
    await page.locator('#practice-cases').fill(JSON.stringify([
      { name: 'First', stdin, expected: '42\n' },
      { name: 'Second', stdin: language === 'sql' ? '' : '42\n', expected: language === 'sql' ? '42\n' : '84\n' },
    ]));
    await page.locator('#practice-run').click();
    await expect(page.locator('#practice-status')).toContainText('2 / 2 passed', { timeout: 245_000 });
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('#practice-tool').selectOption('benchmark');
    await page.locator('#practice-rounds').fill('2');
    await page.locator('#practice-warmup').selectOption('1');
    await page.locator('#practice-run').click();
    await expect(page.locator('#practice-status')).toContainText('Benchmark complete', { timeout: 245_000 });
    await expect(page.locator('#practice-output')).toHaveValue(/"median"/);
    await expect(page.locator('iframe')).toHaveCount(0);
    if (language === 'sql') {
      await page.locator('#practice-tool').selectOption('cases');
      await page.locator('#practice-cases').fill('[{"stdin":"21","expected":""},{"stdin":"","expected":"42\\n"}]');
      await page.locator('#practice-run').click();
      await expect(page.locator('#practice-status')).toContainText('batch stopped after runtime failure');
      await expect(page.locator('#practice-output')).toHaveValue(/SQL does not consume standard input/);
      await page.setViewportSize({ width: 320, height: 568 });
      expect(await page.locator('#practice-dialog').evaluate(dialog => dialog.scrollHeight <= dialog.clientHeight && dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
    }
    await page.locator('#practice-close').click();
    await expect(page.locator('#stdin')).toHaveValue(stdin);
    await expect.poll(() => page.evaluate(language => {
      const workspace = JSON.parse(localStorage.getItem('cotg.workspace.v1')!);
      return workspace.documents[language].source;
    }, language)).toBe(code);
    await expect(page.locator('#run')).toBeEnabled();
  });
}

test('exact and normalized case comparisons are explicit; failed runs never produce benchmark statistics', async ({ page }) => {
  await page.goto('./'); await source(page, 'javascript', 'console.log("hello   ");');
  await open(page, 'Multi-case verification');
  await page.locator('#practice-cases').fill('[{"stdin":"","expected":"hello"}]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('0 / 1 passed');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-comparison').selectOption('final-whitespace');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('1 / 1 passed');
  await page.locator('#practice-close').click();
  await source(page, 'javascript', 'throw new Error("benchmark failed deliberately");');
  await open(page, 'Multi-case verification');
  await page.locator('#practice-cases').fill('[{"stdin":"","expected":""},{"stdin":"","expected":""}]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toHaveText('0 / 2 passed');
  await expect(page.locator('#practice-output')).toHaveValue(/"exitCode": 1/);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#practice-tool').selectOption('benchmark');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Benchmark failed');
  await expect(page.locator('#practice-output')).not.toHaveValue(/"median"/);
  await expect(page.locator('#practice-output')).toHaveValue(/benchmark failed deliberately/);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('practice owns execution/editor locks; main Stop, cancel and dialog close dispose the runtime and allow a normal run', async ({ page }) => {
  await page.goto('./'); await source(page, 'javascript', 'while (true) {}');
  await open(page, 'Multi-case verification');
  for (const stop of ['main', 'cancel', 'close']) {
    if (!await page.locator('#practice-dialog').isVisible()) await open(page, 'Multi-case verification');
    await page.locator('#practice-tab-configure').click();
    await page.locator('#practice-run').click();
    await expect(page.locator('#practice-cancel')).toBeVisible();
    for (const id of ['run', 'debug', 'new-tab', 'language', 'format', 'reset', 'import']) await expect(page.locator(`#${id}`)).toBeDisabled();
    await expect(page.getByRole('textbox', { name: 'Editor content', exact: true, includeHidden: true })).not.toBeEditable();
    await expect(page.locator('#stdin')).not.toBeEditable();
    if (stop === 'main') await page.evaluate(() => (document.getElementById('stop') as HTMLButtonElement).click());
    else await page.locator(stop === 'cancel' ? '#practice-cancel' : '#practice-close').click();
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.locator('#run')).toBeEnabled();
  }
  await source(page, 'javascript', 'console.log("recovered");');
  await page.locator('#run').click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.locator('#console')).toContainText('recovered');
  await page.locator('#language').selectOption('java');
  await open(page, 'Multi-case verification'); await expect(page.locator('#practice-run')).toBeDisabled();
  await page.locator('#practice-tool').selectOption('benchmark'); await expect(page.locator('#practice-run')).toBeDisabled();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('practice refuses another execution owner and rejects malformed configurations without starting a runtime', async ({ page }) => {
  await page.goto('./'); await source(page, 'javascript', 'while (true) {}');
  await page.locator('#run').click();
  await expect(page.locator('#run-state')).toContainText('Running');
  await open(page, 'Multi-case verification'); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('finish execution');
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect(page.locator('#practice-cancel')).toBeHidden();
  await page.locator('#practice-close').click();
  await expect(page.locator('#run-state')).toContainText('Running');
  await page.locator('#stop').click(); await expect(page.locator('iframe')).toHaveCount(0);
  await open(page, 'Multi-case verification');
  await page.locator('#practice-cases').fill('{broken'); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Verification failed');
  await expect(page.locator('#run')).toBeEnabled(); await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#practice-tool').selectOption('benchmark');
  await page.locator('#practice-rounds').fill('0'); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('1..5 measured runs');
  await expect(page.locator('#run')).toBeEnabled(); await expect(page.locator('iframe')).toHaveCount(0);
});

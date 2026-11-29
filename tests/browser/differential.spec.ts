import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, language: string, text: string) {
  await page.locator('#language').selectOption(language);
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText(text);
}
async function open(page: Page, reference: string, inputs = [{ name: 'Sample', stdin: '' }]) {
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill('Differential execution runner');
  await page.keyboard.press('Enter');
  await expect(page.locator('#practice-dialog')).toBeVisible();
  await page.locator('#practice-differential-part').selectOption('reference');
  await page.locator('#practice-reference-source').fill(reference);
  await page.locator('#practice-differential-part').selectOption('inputs');
  await page.locator('#practice-differential-cases').fill(JSON.stringify(inputs));
}
async function result(page: Page) {
  while (await page.locator('#practice-page-prev').isEnabled()) await page.locator('#practice-page-prev').click();
  let text = '';
  for (;;) {
    text += await page.locator('#practice-output').inputValue();
    if (await page.locator('#practice-page-next').isDisabled()) return JSON.parse(text);
    await page.locator('#practice-page-next').click();
  }
}

for (const [language, candidate, reference] of [
  ['javascript', 'console.log(Number(prompt()) * 2);', 'const n = Number(prompt()); console.log(n + n);'],
  ['typescript', 'const n: number = Number(prompt()); console.log(n * 2);', 'const n: number = Number(prompt()); console.log(n + n);'],
  ['python', 'print(int(input()) * 2)', 'n = int(input())\nprint(n + n)'],
  ['c', '#include <stdio.h>\nint main(void) { int n; scanf("%d", &n); printf("%d\\n", n*2); return 0; }', '#include <stdio.h>\nint main(void) { int n; scanf("%d", &n); printf("%d\\n", n+n); return 0; }'],
  ['cpp', '#include <iostream>\nint main() { int n; std::cin >> n; std::cout << n*2 << std::endl; }', '#include <iostream>\nint main() { int n; std::cin >> n; std::cout << n+n << std::endl; }'],
  ['csharp', 'using System;\nConsole.WriteLine(int.Parse(Console.ReadLine()!) * 2);', 'using System;\nvar n = int.Parse(Console.ReadLine()!); Console.WriteLine(n + n);'],
  ['php', '<?php $in = fopen("php://input", "r"); echo ((int)trim(fgets($in)) * 2) . "\\n";', '<?php $in = fopen("php://input", "r"); $n = (int)trim(fgets($in)); echo ($n + $n) . "\\n";'],
  ['lua', 'print(tonumber(io.read("*l")) * 2)', 'local n = tonumber(io.read("*l"))\nprint(n + n)'],
  ['sql', 'CREATE TABLE numbers(n INTEGER); INSERT INTO numbers VALUES(21); SELECT n*2 FROM numbers;', 'CREATE TABLE numbers(n INTEGER); INSERT INTO numbers VALUES(21); SELECT n+n FROM numbers;'],
]) {
  test(`${language}: differential runner executes independent candidate/reference programs through the actual provider`, async ({ page }) => {
    await page.goto('./'); await source(page, language, candidate);
    const stdin = language === 'sql' ? '' : '21\n';
    await page.locator('#stdin').fill(stdin);
    await open(page, reference, [{ name: 'Doubled', stdin }]);
    await page.locator('#practice-run').click();
    await expect(page.locator('#practice-status')).toHaveText('1 / 1 matched', { timeout: 245_000 });
    const comparison = await result(page);
    expect(comparison.cases[0].candidate.stdout).toBe('42\n');
    expect(comparison.cases[0].reference.stdout).toBe('42\n');
    expect(comparison.cases[0].matched).toBe(true);
    await expect(page.locator('iframe')).toHaveCount(0);
    if (language === 'sql') {
      await page.locator('#practice-tab-configure').click();
      await page.locator('#practice-differential-cases').fill('[{"stdin":"not supported"}]');
      await page.locator('#practice-run').click();
      await expect(page.locator('#practice-status')).toContainText('batch stopped after runtime failure');
      const failure = await result(page);
      expect(failure.cases[0].reference).toBeNull();
      expect(failure.cases[0].candidate.error).toContain('SQL does not consume standard input');
    }
    await page.locator('#practice-close').click();
    await expect(page.locator('#stdin')).toHaveValue(stdin);
    await expect.poll(() => page.evaluate(language => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents[language].source, language)).toBe(candidate);
    await expect(page.locator('#run')).toBeEnabled();
  });
}

test('differential batches expose real mismatches and normalization never turns failed programs into agreement', async ({ page }) => {
  await page.goto('./'); await source(page, 'javascript', 'console.log(Number(prompt()) * 2);');
  await open(page, 'console.log(Number(prompt()) * 3);', [{ name: 'Zero agrees', stdin: '0' }, { name: 'One differs', stdin: '1' }]);
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toHaveText('1 / 2 matched');
  const compared = await result(page);
  expect(compared.cases.map((item: { matched: boolean }) => item.matched)).toEqual([true, false]);
  expect(compared.cases[1].reference.stdout).toBe('3\n');
  await page.locator('#practice-close').click();
  await source(page, 'javascript', 'console.log("hello   ");');
  await open(page, 'console.log("hello");');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toHaveText('0 / 1 matched');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-differential-comparison').selectOption('final-whitespace');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toHaveText('1 / 1 matched');
  await page.locator('#practice-close').click();
  const failing = 'throw new Error("deliberate synthetic failure");';
  await source(page, 'javascript', failing); await open(page, failing);
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toHaveText('0 / 1 matched');
  const failure = await result(page);
  expect(failure.cases[0].candidate.exitCode).toBe(1);
  expect(failure.cases[0].reference.exitCode).toBe(1);
  expect(failure.cases[0].reference.stderr).toContain('deliberate synthetic failure');
});

test('cancel and close during the reference run release exclusive controls and preserve ordinary execution', async ({ page }) => {
  await page.goto('./'); await source(page, 'javascript', 'console.log(42);');
  for (const stop of ['cancel', 'close']) {
    await open(page, 'while (true) {}'); await page.locator('#practice-run').click();
    await expect(page.locator('#practice-status')).toContainText(/Reference .*Running on your device/);
    for (const id of ['run', 'debug', 'new-tab', 'language', 'format', 'reset', 'import']) await expect(page.locator(`#${id}`)).toBeDisabled();
    await expect(page.getByRole('textbox', { name: 'Editor content', exact: true, includeHidden: true })).not.toBeEditable();
    await page.locator(`#practice-${stop}`).click();
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.locator('#run')).toBeEnabled();
    if (stop === 'cancel') await page.locator('#practice-close').click();
  }
  await page.locator('#run').click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.locator('#console')).toContainText('42');
});

test('differential validation and editor-only Java never start a runtime', async ({ page }) => {
  await page.goto('./'); await open(page, '');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Paste a same-language reference');
  await page.locator('#practice-tab-configure').click();
  await page.locator('#practice-differential-part').selectOption('reference');
  await page.locator('#practice-reference-source').fill('console.log(42);');
  await page.locator('#practice-differential-part').selectOption('inputs');
  await page.locator('#practice-differential-cases').fill('[{"stdin":""},{},{},{},{}]');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('1..4 cases');
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.locator('#practice-close').click(); await page.locator('#language').selectOption('java');
  await open(page, 'public class Main {}');
  await expect(page.locator('#practice-run')).toBeDisabled();
  await expect(page.locator('#practice-status')).toContainText('editor-only');
  await expect(page.locator('iframe')).toHaveCount(0);
});

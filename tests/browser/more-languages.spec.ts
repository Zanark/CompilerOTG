import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
}
async function run(page: Page, language: string, text: string, input = '') {
  await page.getByLabel('Programming language').selectOption(language);
  await source(page, text);
  await page.getByLabel('Standard input supplied before execution').fill(input);
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeEnabled({ timeout: 245_000 });
}
async function exportedSource(page: Page, language: string) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project', exact: true }).click();
  const stream = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString()).documents[language].source as string;
}
const programs = [
  ['php', '<?php\n$in = fopen("php://input", "r");\n$n = (int) fgets($in);\necho "answer: " . ($n * 7) . "\\n";\necho fgets($in);\necho feof($in) || fgets($in) === false ? "EOF" : "not EOF";', '6\ncaf\u00e9 \u{1f30a}\n', 'answer: 42', 'EOF'],
  ['lua', 'local n = tonumber(io.read("*l"))\nprint("answer: " .. n * 7)\nio.write(io.read("*l") .. "\\n")\nprint(io.read("*l") == nil and "EOF" or "not EOF")\n', '6\ncaf\u00e9 \u{1f30a}\n', 'answer: 42', 'EOF'],
  ['sql', "CREATE TABLE scores (name TEXT, value INTEGER);\nINSERT INTO scores VALUES ('caf\u00e9 \u{1f30a}', 6), ('other', 7);\nSELECT name, value * 7 FROM scores WHERE value = 6;", '', 'caf\u00e9 \u{1f30a}|42', 'caf\u00e9'],
] as const;
for (const [language, code, input, expected, last] of programs) {
  test(`${language}: actual engine, Unicode, input or database, and a fresh second run`, async ({ page }) => {
    const external: string[] = [];
    page.on('request', request => {
      if (!request.url().startsWith(new URL(test.info().project.use.baseURL!).origin)
        && !request.url().startsWith('blob:') && !request.url().startsWith('data:')) external.push(request.url());
    });
    await page.goto('./');
    await run(page, language, code, input);
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    await expect(page.getByLabel('Program output')).toContainText(expected);
    await expect(page.getByLabel('Program output')).toContainText(last);
    if (language === 'php') await expect(page.getByLabel('Program output')).not.toContainText('Content-type:');
    if (language !== 'sql') await expect(page.getByLabel('Program output')).toContainText('caf\u00e9 \u{1f30a}');
    await expect(page.locator('iframe')).toHaveCount(0);
    const again = language === 'sql' ? 'CREATE TABLE scores (id INTEGER); SELECT 99;'
      : language === 'php' ? '<?php echo isset($n) ? "leaked" : "fresh";'
        : 'print(n == nil and "fresh" or "leaked")';
    await run(page, language, again);
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    await expect(page.getByLabel('Program output')).toContainText(language === 'sql' ? '99' : 'fresh');
    expect(external).toEqual([]);
  });
}
for (const [language, code] of [
  ['php', '<?php\nthrow new Exception("php failure");'],
  ['lua', 'local x = 1\nerror("lua failure")'],
  ['sql', 'SELECT 1;\nSELECT missing FROM missing_table;'],
]) {
  test(`${language}: actual errors highlight source, then recover`, async ({ page }) => {
    await page.goto('./');
    await run(page, language, code);
    await expect(page.locator('#run-state')).not.toHaveText('Exited with code 0');
    await expect(page.locator('#code-status')).toHaveText('Error at line 2');
    await expect(page.locator('.run-error-line')).toBeVisible();
    await run(page, language, language === 'sql' ? 'SELECT 42;' : language === 'php' ? '<?php echo 42;' : 'print(42)');
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    await expect(page.getByLabel('Program output')).toContainText('42');
    await expect(page.locator('.run-error-line')).toHaveCount(0);
  });
}
for (const [language, code] of [
  ['php', '<?php\nfunction broken( {'],
  ['lua', 'print("not reached")\nlocal = broken'],
  ['sql', 'SELECT 1;\nSELEC broken;'],
]) {
  test(`${language}: native syntax errors identify the actual line`, async ({ page }) => {
    await page.goto('./');
    await run(page, language, code);
    await expect(page.locator('#run-state')).not.toHaveText('Exited with code 0');
    await expect(page.locator('#code-status')).toHaveText('Error at line 2');
    await expect(page.locator('.run-error-line')).toBeVisible();
  });
}
for (const language of ['php', 'lua']) {
  test(`${language}: native exits retain status and successful stderr is not a source error`, async ({ page }) => {
    await page.goto('./');
    for (const status of [0, 7]) {
      const code = language === 'php'
        ? `<?php trigger_error("native warning", E_USER_WARNING); echo "before"; exit(${status});`
        : `io.stderr:write("native warning\\n"); print("before"); os.exit(${status})`;
      await run(page, language, code);
      await expect(page.locator('#run-state')).toHaveText(`Exited with code ${status}`);
      await expect(page.getByLabel('Program output')).toContainText('before');
      await expect(page.getByLabel('Program output')).toContainText('native warning');
      await expect(page.locator('.run-error-line')).toHaveCount(0);
    }
  });
}
for (const [language, code] of [
  ['php', '<?php echo str_repeat("x", 70000);'],
  ['lua', 'io.write(string.rep("x", 70000))'],
  ['sql', "SELECT printf('%070000d', 1);"],
]) {
  test(`${language}: actual engine output is bounded and disposed`, async ({ page }) => {
    await page.goto('./');
    await run(page, language, code);
    await expect(page.locator('#run-state')).toHaveText('Run failed');
    const output = await page.getByLabel('Program output').innerText();
    expect(output.slice(-300)).toContain('Output limit reached');
    expect(output.length).toBeLessThanOrEqual(64_000);
    await expect(page.locator('iframe')).toHaveCount(0);
    await run(page, language, language === 'sql' ? 'SELECT 42;' : language === 'php' ? '<?php echo 42;' : 'print(42)');
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    await expect(page.getByLabel('Program output')).toContainText('42');
  });
}
test('new languages have real undoable formatting, snippets and full formatted copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  for (const [language, code, expected, snippet] of [
    ['php', '<?php function greet($x){return "caf\u00e9".$x;} echo greet("!");', 'return "caf\u00e9" . $x;', 'foreach'],
    ['lua', 'local function greet(x)return "caf\u00e9"..x end\nprint(greet("!"))', '    return "caf\u00e9" .. x', 'function'],
    ['sql', "select name from names where name='caf\u00e9';", 'SELECT', 'select'],
  ]) {
    await page.getByLabel('Programming language').selectOption(language);
    await source(page, code);
    const original = await exportedSource(page, language);
    await page.getByRole('button', { name: 'Format code', exact: true }).click();
    await expect(page.locator('#code-status')).toHaveText('Formatted', { timeout: 35_000 });
    await expect(page.locator('.view-lines')).toContainText(expected);
    await page.getByRole('button', { name: 'Copy formatted code', exact: true }).click();
    await expect(page.locator('#code-status')).toContainText('Copied formatted');
    const copy = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copy).toContain(expected);
    expect(copy.endsWith('\n')).toBe(true);
    expect(await exportedSource(page, language)).toBe(copy);
    await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
    await page.keyboard.press('Control+KeyZ');
    expect(await exportedSource(page, language)).toBe(original);
    await page.getByRole('button', { name: 'Copy formatted code', exact: true }).click();
    await expect(page.locator('#code-status')).toContainText('Copied formatted');
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(copy);
    await source(page, snippet);
    await page.keyboard.press('Control+Space');
    await expect(page.locator('.suggest-widget.visible')).toContainText(snippet);
  }
});
for (const [language, infinite] of [
  ['php', '<?php while (true) {}'],
  ['lua', 'while true do end'],
  ['sql', 'WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n) SELECT sum(x) FROM n;'],
]) {
  test(`${language}: Stop and automatic timeout dispose real engine`, async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Programming language').selectOption(language);
    await source(page, infinite);
    await page.getByRole('button', { name: 'Run code', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Running on your device\u2026', { timeout: 120_000 });
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Stopped');
    await expect(page.locator('iframe')).toHaveCount(0);
    await run(page, language, infinite);
    await expect(page.locator('#run-state')).toHaveText('Run failed');
    await expect(page.getByLabel('Program output')).toContainText('15 seconds');
    await expect(page.locator('iframe')).toHaveCount(0);
  });
}
test('SQL stdin and missing new runtime assets fail explicitly', async ({ page }) => {
  await page.goto('./');
  await run(page, 'sql', 'SELECT 42;', 'not SQL input');
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('does not consume standard input');
  for (const [language, asset, code] of [
    ['lua', '**/runtimes/lua/glue.wasm', 'print("must not succeed")'],
    ['php', '**/runtimes/wasi/php-cgi-8.2.0.wasm', '<?php echo "must not succeed";'],
    ['sql', '**/runtimes/wasi/sqlite.wasm', 'SELECT 42;'],
  ]) {
    await page.route(asset, route => route.abort());
    await run(page, language, code);
    await expect(page.locator('#run-state')).toHaveText('Run failed');
    await expect(page.locator('iframe')).toHaveCount(0);
  }
});

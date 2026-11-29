import { test, expect, type Page } from '@playwright/test';
import { dsaCatalogue } from '../../src/dsa-catalogue.ts';
import '../../src/dsa-variants.ts';
import { languages, type LanguageId } from '../../src/languages.ts';
import { newWorkspace } from '../../src/workspace.ts';

async function source(page: Page, text: string) {
  const editor = page.getByRole('textbox', { name: 'Editor content', exact: true });
  await editor.focus(); await page.keyboard.press('Control+KeyA'); await page.keyboard.insertText(text); await page.keyboard.press('Escape');
}
async function open(page: Page) {
  await page.getByRole('button', { name: 'DSA library', exact: true }).click();
  await expect(page.locator('#dsa-panel')).toBeVisible();
}
test('DSA library follows actual active tabs, preserves per-language drafts, and exposes honest availability', async ({ page }) => {
  await page.goto('./');
  await page.locator('#language').selectOption('csharp');
  await open(page);
  await expect(page.locator('#dsa-target')).toContainText('C#');
  await page.locator('#dsa-search').fill('hash map');
  await expect(page.locator('#dsa-helper')).toHaveValue(/Dictionary<int, int>/);
  await expect(page.locator('#dsa-example')).toHaveValue(/TryGetValue/);
  for (const id of ['dsa-helper', 'dsa-example']) {
    await expect(page.locator(`#${id}`)).toHaveCSS('font-family', /Consolas/);
  }
  await page.locator('#dsa-example').fill('System.Console.WriteLine("draft");');
  await page.locator('#new-tab').click();
  await page.locator('#language').selectOption('python');
  await expect(page.locator('#dsa-target')).toContainText('Python');
  await expect(page.locator('#dsa-helper')).toHaveValue(/def cotg_frequency/);
  await page.locator('#code-tabs [role="tab"]').first().click();
  await expect(page.locator('#dsa-example')).toHaveValue('System.Console.WriteLine("draft");');
  await page.locator('#language').selectOption('c');
  await page.locator('#dsa-ready').uncheck();
  await expect(page.locator('#dsa-detail')).toContainText('No C helper is shipped');
  await expect(page.locator('#dsa-insert')).toHaveCount(0);
  await page.locator('#language').selectOption('java');
  await expect(page.locator('#dsa-target')).toContainText('Editor only');
  await expect(page.locator('#dsa-open-example')).toHaveText('Open editor-only example');
  await page.locator('#dsa-search').fill('not-a-real-pattern');
  await expect(page.locator('#dsa-results')).toContainText('No matching');
  await expect(page.locator('#dsa-detail')).toBeEmpty();
});
test('helper insertion preserves source and selected text, blocks duplicates and undoes as one edit', async ({ page }) => {
  await page.goto('./');
  await source(page, 'console.log("kept");\n');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Control+Shift+End');
  await open(page);
  await page.locator('#dsa-insert').click();
  await expect(page.locator('.view-lines')).toContainText('console.log("kept")');
  await expect(page.locator('.view-lines')).toContainText('cotg-dsa:frequency');
  await page.locator('#dsa-insert').click();
  await expect(page.locator('#dsa-status')).toContainText('already marked');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyZ');
  await expect(page.locator('.view-lines')).not.toContainText('cotg-dsa');
  await expect(page.locator('.view-lines')).toContainText('console.log("kept")');
  await page.locator('#dsa-open-example').click();
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(2);
  await expect(page.locator('#filename')).toHaveText('dsa-frequency.js');
  await page.reload();
  await expect(page.locator('.view-lines')).toContainText('cotg_frequency');
  await page.locator('#code-tabs [role="tab"]').first().click();
  await expect(page.locator('.view-lines')).toContainText('console.log("kept")');
});
test('DSA empty workspace, debug locks, reset cancellation and keyboard/mobile glass controls remain safe', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var value = 2;\nconsole.log(value);\n');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.locator('#toggle-breakpoint').click();
  await page.locator('#debug').click();
  await expect(page.locator('#run-state')).toContainText('Paused at line');
  await open(page);
  await expect(page.locator('#dsa-insert')).toBeDisabled();
  await expect(page.locator('#dsa-open-example')).toBeDisabled();
  await page.locator('#stop').click();
  await expect(page.locator('#dsa-insert')).toBeEnabled();
  await page.locator('#dsa-example').fill('custom draft');
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#dsa-detail').getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(page.locator('#dsa-example')).toHaveValue('custom draft');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Close tab 1', exact: true }).click();
  await expect(page.locator('#dsa-target')).toContainText('No active tab');
  await expect(page.locator('#dsa-insert')).toBeDisabled();
  await expect(page.locator('#dsa-open-example')).toBeEnabled();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#dsa-panel')).toHaveCSS('border-radius', '0px');
  await page.locator('#dsa-search').focus(); await page.keyboard.press('Escape');
  await expect(page.locator('#dsa-panel')).not.toBeVisible();
  await expect(page.locator('#dsa')).toBeFocused();
});

function batch(language: LanguageId) {
  const entries = dsaCatalogue.filter(entry => entry.variants[language]);
  const helpers: string[] = [], bodies: string[] = [];
  for (const [i, entry] of entries.entries()) {
    const variant = entry.variants[language]!;
    if (language === 'csharp') {
      helpers.push(variant.helper);
      const start = variant.example.indexOf('public static void Main() {') + 'public static void Main() {'.length;
      const end = variant.example.indexOf('\n    }\n}', start);
      if (end < 0) throw new Error(`Missing C# Main: ${entry.id}`);
      bodies.push(`{ System.Console.WriteLine("CASE:${i}");\n${variant.example.slice(start, end)}\n}`);
    } else if (language === 'c' || language === 'cpp') {
      helpers.push(variant.helper);
      const start = variant.example.lastIndexOf(language === 'c' ? 'int main(void) {' : 'int main() {');
      const body = variant.example.slice(variant.example.indexOf('{', start)+1, variant.example.lastIndexOf('}')).replace(/return 0;/g, '');
      const print = language === 'c' ? `printf("\\nCASE:${i}\\n");` : `std::cout << "\\nCASE:${i}\\n";`;
      bodies.push(`{\n${print}\n${body}\n}`);
    } else if (language === 'python') {
      bodies.push(`print("CASE:${i}")\nexec(${JSON.stringify(variant.example)})`);
    } else if (language === 'lua') {
      bodies.push(`do\nprint("CASE:${i}")\n${variant.example}\nend`);
    } else if (language === 'php') {
      bodies.push(`echo "CASE:${i}\\n";\n${variant.example.replace('<?php', '')}`);
    } else if (language === 'sql') {
      bodies.push(`SELECT 'CASE:${i}';\n${variant.example}`);
    } else bodies.push(`{\nconsole.log("CASE:${i}");\n${variant.example}\n}`);
  }
  const body = bodies.join('\n');
  const source = language === 'csharp' ? `public class Program { public static void Main() {\n${body}\n} }\n${helpers.join('\n')}`
    : language === 'c' || language === 'cpp' ? `${helpers.join('\n')}\nint main(${language === 'c' ? 'void' : ''}) {\n${body}\nreturn 0;\n}`
    : language === 'php' ? `<?php\n${body}` : body;
  return { entries, source };
}
for (const language of languages.filter(item => item.id !== 'java')) {
  test(`DSA catalogue executes every ${language.name} variant in the real browser runtime`, async ({ page }) => {
    const { entries, source: program } = batch(language.id);
    const project = newWorkspace(); project.active = language.id; project.documents[language.id].source = program;
    await page.addInitScript(workspace => localStorage.setItem('cotg.workspace.v1', JSON.stringify(workspace)), project);
    await page.goto('./');
    await expect(page.getByRole('textbox', { name: 'Editor content', exact: true })).toBeVisible();
    await page.locator('#run').click();
    await expect(page.locator('#run-state')).toHaveText(/^(Exited with code \d+|Run failed)$/, { timeout: 270_000 });
    const output = (await page.locator('#console').innerText()).replace(/\r/g, '');
    expect(await page.locator('#run-state').innerText(), output).toBe('Exited with code 0');
    for (const [i, entry] of entries.entries()) {
      const segment = output.split(`CASE:${i}\n`)[1]?.split(/\nCASE:/)[0]?.trim();
      expect(segment, `${language.id}/${entry.id}`).toBe(entry.variants[language.id]!.expected);
    }
  });
}

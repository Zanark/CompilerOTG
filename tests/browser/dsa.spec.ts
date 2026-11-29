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
async function view(page: Page, name: string) {
  await page.getByRole('tab', { name, exact: true }).click();
  await expect(page.locator(`#dsa-view-${name.toLowerCase()}`)).toBeVisible();
}
test('DSA library follows actual active tabs, preserves per-language drafts, and exposes honest availability', async ({ page }) => {
  await page.goto('./');
  await page.locator('#language').selectOption('csharp');
  await open(page);
  await expect(page.locator('#dsa-target')).toContainText('C#');
  await page.locator('#dsa-search').fill('hash map');
  await view(page, 'Helper');
  await expect(page.locator('#dsa-helper')).toHaveValue(/Dictionary<int, int>/);
  await view(page, 'Example');
  await expect(page.locator('#dsa-example')).toHaveValue(/TryGetValue/);
  for (const id of ['dsa-helper', 'dsa-example']) {
    await expect(page.locator(`#${id}`)).toHaveCSS('font-family', /Consolas/);
  }
  await page.locator('#dsa-example').fill('System.Console.WriteLine("draft");');
  const draft = await page.locator('#dsa-example').inputValue();
  await page.locator('#new-tab').click();
  await page.locator('#language').selectOption('python');
  await expect(page.locator('#dsa-target')).toContainText('Python');
  await view(page, 'Helper');
  await expect(page.locator('#dsa-helper')).toHaveValue(/def cotg_frequency/);
  await page.locator('#code-tabs [role="tab"]').first().click();
  await view(page, 'Example');
  await expect(page.locator('#dsa-example')).toHaveValue(draft);
  await page.locator('#language').selectOption('c');
  await view(page, 'Browse');
  await page.locator('#dsa-filters-toggle').click();
  await page.locator('#dsa-ready').uncheck();
  await page.locator('#dsa-filters-close').click();
  await view(page, 'Helper');
  await expect(page.locator('#dsa-helper')).toHaveAttribute('placeholder', /No C helper is shipped/);
  await expect(page.locator('#dsa-insert')).toBeDisabled();
  await page.locator('#language').selectOption('java');
  await expect(page.locator('#dsa-target')).toContainText('Editor only');
  await expect(page.locator('#dsa-open-example')).toHaveText('Open editor-only example');
  await view(page, 'Browse');
  await page.locator('#dsa-search').fill('not-a-real-pattern');
  await expect(page.locator('#dsa-results')).toContainText('No matching');
  await expect(page.locator('#dsa-title')).toHaveText('No block selected');
});
test('helper insertion preserves source and selected text, blocks duplicates and undoes as one edit', async ({ page }) => {
  await page.goto('./');
  await source(page, 'console.log("kept");\n');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Control+Shift+End');
  await open(page);
  await view(page, 'Helper');
  await page.locator('#dsa-insert').click();
  await expect(page.locator('.view-lines')).toContainText('console.log("kept")');
  await expect(page.locator('.view-lines')).toContainText('cotg-dsa:frequency');
  await page.locator('#dsa-insert').click();
  await expect(page.locator('#notice')).toContainText('already marked');
  await page.getByRole('button', { name: 'Dismiss notification', exact: true }).click();
  await expect(page.locator('#notice')).toBeHidden();
  await page.locator('#dsa-insert').click();
  await expect(page.locator('#notice')).toContainText('already marked');
  await page.locator('#dismiss-notice').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#notice')).toBeHidden();
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyZ');
  await expect(page.locator('.view-lines')).not.toContainText('cotg-dsa');
  await expect(page.locator('.view-lines')).toContainText('console.log("kept")');
  await view(page, 'Example');
  await page.locator('#dsa-open-example').click();
  await page.getByRole('button', { name: 'Dismiss library notification', exact: true }).click();
  await expect(page.locator('#dsa-status')).toBeHidden();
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
  await view(page, 'Helper');
  await expect(page.locator('#dsa-insert')).toBeDisabled();
  await expect(page.locator('#dsa-open-example')).toBeDisabled();
  await page.locator('#stop').click();
  await expect(page.locator('#dsa-insert')).toBeEnabled();
  await view(page, 'Example');
  await page.locator('#dsa-example').fill('custom draft');
  const draft = await page.locator('#dsa-example').inputValue();
  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#dsa-detail').getByRole('button', { name: 'Reset example', exact: true }).click();
  await expect(page.locator('#dsa-example')).toHaveValue(draft);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Close tab 1', exact: true }).click();
  await expect(page.locator('#dsa-target')).toContainText('No active tab');
  await expect(page.locator('#dsa-insert')).toBeDisabled();
  await expect(page.locator('#dsa-open-example')).toBeEnabled();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#dsa-panel')).toHaveCSS('border-radius', '0px');
  await page.locator('#dsa-close').focus(); await page.keyboard.press('Escape');
  await expect(page.locator('#dsa-panel')).not.toBeVisible();
  await expect(page.locator('#dsa')).toBeFocused();
});

test('roadmap phases, simple explanations and reference-only topics are accessible without long lists', async ({ page }) => {
  await page.goto('./'); await open(page);
  await page.locator('#dsa-filters-toggle').click();
  await page.locator('#dsa-stage').selectOption('hashmap');
  await page.locator('#dsa-category').selectOption('hashmap-grouping');
  await expect(page.locator('#dsa-results')).toHaveText('Reference topic. No helper is shipped yet.');
  await page.locator('#dsa-category').selectOption('hashmap-complement');
  await page.locator('#dsa-filters-close').click();
  await page.locator('#dsa-results button').click();
  await expect(page.locator('#dsa-title')).toContainText('Two sum');
  await page.getByRole('button', { name: 'What does this block do?', exact: true }).click();
  await expect(page.getByRole('tooltip')).toContainText('puzzle piece');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await expect(page.locator('#dsa-panel')).toBeVisible();
  await view(page, 'Learn');
  await expect(page.locator('#dsa-lesson-text')).toContainText('two different original positions');
  await view(page, 'Browse');
  await page.locator('#dsa-filters-toggle').click();
  await page.locator('#dsa-stage').selectOption('graph-core');
  await page.locator('#dsa-category').selectOption('section-22');
  await page.locator('#dsa-filters-close').click();
  await page.locator('#dsa-results button').click();
  await expect(page.locator('#dsa-helper')).toHaveValue(/cotg_bfs/);
  await view(page, 'Learn');
  await expect(page.locator('#dsa-lesson-text')).toContainText('ripple');
  await page.locator('#dsa-tab-learn').focus(); await page.keyboard.press('Home');
  await expect(page.locator('#dsa-tab-browse')).toBeFocused();
});

test('library, editor and output share bounds; pages and responsive tabs avoid document scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('./'); await open(page);
  const bounds = () => page.evaluate(() => {
    const box = (id: string) => document.getElementById(id)!.getBoundingClientRect();
    return {
      ends: ['dsa-panel', 'editor-pane', 'console-pane'].map(id => id === 'console-pane' ? document.querySelector('.io-column')!.getBoundingClientRect().bottom : box(id).bottom),
      aligned: Math.abs(box('dsa').right - box('editor-pane').right) < 2,
      overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight,
      libraryOverflow: box('dsa-panel').height < document.getElementById('dsa-panel')!.scrollHeight,
    };
  });
  await expect.poll(async () => (await bounds()).aligned).toBe(true);
  await expect.poll(async () => Math.max(...(await bounds()).ends) - Math.min(...(await bounds()).ends)).toBeLessThan(2);
  expect((await bounds()).overflow).toBe(false);
  expect((await bounds()).libraryOverflow).toBe(false);
  const seen = new Set<string>();
  while (true) {
    for (const name of await page.locator('#dsa-results button').allTextContents()) seen.add(name);
    if (await page.locator('#dsa-next').isDisabled()) break;
    await page.locator('#dsa-next').click();
  }
  expect(seen.size).toBe(24);
  await page.locator('#dsa-results button').last().click();
  const native = dsaCatalogue.find(item => item.title === [...seen].at(-1))!.variants.javascript!;
  const chunks: string[] = [];
  while (true) {
    chunks.push(await page.locator('#dsa-helper').inputValue());
    expect(await page.locator('#dsa-helper').evaluate(field => field.scrollHeight <= field.clientHeight && field.scrollWidth <= field.clientWidth)).toBe(true);
    if (await page.locator('#dsa-helper-next').isDisabled()) break;
    await page.locator('#dsa-helper-next').click();
  }
  expect(chunks.join('')).toBe(native.helper);
  for (const viewport of [{ width: 1366, height: 768 }, { width: 360, height: 800 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    await view(page, 'Browse');
    expect(await page.locator('#dsa-panel').evaluate(panel => panel.scrollHeight <= panel.clientHeight)).toBe(true);
    await view(page, 'Helper');
    await expect.poll(() => page.locator('#dsa-helper').evaluate(field => ({
      usable: field.clientHeight >= 44,
      contained: field.scrollHeight <= field.clientHeight + 1,
    }))).toEqual({ usable: true, contained: true });
    await view(page, 'Browse');
  }
  for (const name of ['Editor', 'Console', 'Library']) {
    await page.locator('#workspace-view').getByRole('tab', { name, exact: true }).click();
    await expect(page.locator(name === 'Editor' ? '#editor-pane' : name === 'Console' ? '.io-column' : '#dsa-panel')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  }
  await page.locator('#view-console').click();
  for (const name of ['Input', 'Debugger', 'Output']) {
    await page.locator('#io-views').getByRole('tab', { name, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  }
  await page.locator('#dsa').click();
  await page.locator('#dsa').click();
  await expect(page.locator('#view-library')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#dsa-panel')).toBeVisible();
  const clip = (await page.locator('#workspace-view').boundingBox())!;
  const visibleTabs = await page.screenshot({ clip, animations: 'disabled' });
  await page.locator('#workspace-view').evaluate(element => { element.style.opacity = '0'; });
  const hiddenTabs = await page.screenshot({ clip, animations: 'disabled' });
  await page.locator('#workspace-view').evaluate(element => { element.style.removeProperty('opacity'); });
  expect(visibleTabs.equals(hiddenTabs), 'Workspace navigation must paint above the wallpaper, not merely have visible bounds').toBe(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#dsa')).toHaveCSS('transform', 'none');
});

test('example page edits preserve the rest of the full program when opening a tab', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('./'); await open(page);
  await page.locator('#dsa-search').fill('fenwick');
  await view(page, 'Example');
  const first = await page.locator('#dsa-example').inputValue();
  await page.locator('#dsa-example-next').click();
  const second = await page.locator('#dsa-example').inputValue();
  const original = dsaCatalogue.find(item => item.id === 'fenwick')!.variants.javascript!.example;
  expect(original.slice(first.length, first.length + second.length)).toBe(second);
  await page.locator('#dsa-example').fill(`// my values\n${second}`);
  await page.locator('#dsa-open-example').click();
  await expect.poll(() => page.evaluate(() => {
    const project = JSON.parse(localStorage.getItem('cotg.workspace.v1')!);
    return project.tabs?.find((tab: { id: string }) => tab.id === project.activeTab)?.documents.javascript.source;
  })).toBe(`${original.slice(0, first.length)}// my values\n${original.slice(first.length)}`);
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

import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { recipes } from '../../src/recipes.ts';
import { newWorkspace } from '../../src/workspace.ts';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
}
async function tools(page: Page, section: string) {
  await page.getByRole('button', { name: 'Workspace tools', exact: true }).click();
  await page.getByRole('button', { name: section, exact: true }).click();
}
const file = (name: string, text: string) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });

test('visible wrap toggles are independent, mirror settings, preserve exact code and survive reload', async ({ page }) => {
  await page.goto('./');
  const project = newWorkspace();
  const program = `var message = "${'long code '.repeat(60)}";\nconsole.log(message);`;
  project.documents.javascript = { source: program, stdin: 'keep input\n', breakpoints: [2] };
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(file('wrap.json', JSON.stringify(project)));
  const editorWrap = page.getByRole('button', { name: 'Wrap editor lines', exact: true });
  const consoleWrap = page.getByRole('button', { name: 'Wrap console lines', exact: true });
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(consoleWrap).toHaveAttribute('aria-pressed', 'true');
  await editorWrap.focus();
  await page.keyboard.press('Space');
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.locator('.view-line').count()).toBeGreaterThan(2);
  await consoleWrap.click();
  await page.locator('#debugger-panel summary').click();
  const debuggerWrap = page.getByRole('button', { name: 'Wrap debugger lines', exact: true });
  await debuggerWrap.click();
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'true');
  await expect(consoleWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(debuggerWrap).toHaveAttribute('aria-pressed', 'false');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download current tab', exact: true }).click();
  expect(await readFile((await (await downloaded).path())!, 'utf8')).toBe(program);
  await tools(page, 'Editor settings');
  await expect(page.getByRole('combobox', { name: 'Word wrapping', exact: true })).toHaveValue('on');
  await expect(page.getByRole('combobox', { name: 'Console wrapping', exact: true })).toHaveValue('off');
  await expect(page.getByRole('combobox', { name: 'Debugger wrapping', exact: true })).toHaveValue('off');
  await page.getByRole('combobox', { name: 'Word wrapping', exact: true }).selectOption('off');
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await page.reload();
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(consoleWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#console')).toHaveCSS('white-space', 'pre');
  await page.locator('#debugger-panel summary').click();
  await expect(debuggerWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#stdin')).toHaveValue('keep input\n');
  await expect(page.locator('#breakpoint-list button')).toHaveAttribute('aria-label', 'Remove breakpoint at line 2');
  await tools(page, 'Editor settings');
  await page.getByRole('button', { name: 'Reset view settings', exact: true }).click();
  await expect(editorWrap).toHaveAttribute('aria-pressed', 'false');
  await expect(consoleWrap).toHaveAttribute('aria-pressed', 'true');
  await expect(debuggerWrap).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('cotg.editor.v1'))).toBeNull();
});

test('console and paused debugger wrap real long output and variables without changing content or execution', async ({ page }) => {
  await page.goto('./');
  const message = 'x'.repeat(160);
  const project = newWorkspace();
  const program = `var message = "${message}";\nconsole.log(message);\nvar marker = 1;\nconsole.log(marker);`;
  project.documents.javascript = { source: program, stdin: '', breakpoints: [3] };
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(file('debug-wrap.json', JSON.stringify(project)));
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 3');
  const output = page.locator('#console');
  const value = page.locator('.variable').filter({ has: page.locator('dt', { hasText: /^message$/ }) }).locator('dd');
  await expect(output).toContainText(message);
  await expect(value).toContainText(message);
  const original = { output: await output.textContent(), value: await value.textContent() };
  const overflows = (locator: typeof output) => locator.evaluate(element => element.scrollWidth > element.clientWidth + 1);
  expect(await overflows(output)).toBe(false);
  expect(await overflows(value)).toBe(false);
  await page.getByRole('button', { name: 'Wrap console lines', exact: true }).click();
  expect(await overflows(output)).toBe(true);
  expect(await overflows(value)).toBe(false);
  const debugWrap = page.getByRole('button', { name: 'Wrap debugger lines', exact: true });
  await debugWrap.focus();
  await page.keyboard.press('Enter');
  expect(await overflows(value)).toBe(true);
  await value.evaluate(element => { element.scrollLeft = element.scrollWidth; });
  expect(await value.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Wrap editor lines', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 3');
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
  expect(await output.textContent()).toBe(original.output);
  expect(await value.textContent()).toBe(original.value);
  await debugWrap.click();
  expect(await overflows(value)).toBe(false);
  await page.getByRole('button', { name: 'Wrap console lines', exact: true }).click();
  expect(await overflows(output)).toBe(false);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.javascript.source)).toBe(program);
});

test('toolbar wrapping protects corrupt saves and reports blocked persistence while keeping the view usable', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('cotg.editor.v1')) localStorage.setItem('cotg.editor.v1', '{broken');
  });
  await page.goto('./');
  await page.getByRole('button', { name: 'Wrap console lines', exact: true }).click();
  await expect(page.locator('#console')).toHaveCSS('white-space', 'pre');
  await expect(page.locator('#notice')).toContainText('unreadable data is protected');
  expect(await page.evaluate(() => localStorage.getItem('cotg.editor.v1'))).toBe('{broken');
  await tools(page, 'Editor settings');
  await page.getByRole('button', { name: 'Reset view settings', exact: true }).click();
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'cotg.editor.v1') throw new DOMException('Test preferences quota', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Wrap console lines', exact: true }).click();
  await expect(page.locator('#console')).toHaveCSS('white-space', 'pre');
  await expect(page.locator('#notice')).toContainText('Test preferences quota');
  expect(await page.evaluate(() => localStorage.getItem('cotg.editor.v1'))).toBeNull();
});

test('GitHub navbar link and pane wrap controls stay visible, square and usable on desktop and narrow views', async ({ page, context }) => {
  await page.goto('./');
  const github = page.getByRole('link', { name: 'CompilerOTG on GitHub (opens in a new tab)', exact: true });
  await expect(github).toHaveAttribute('href', 'https://github.com/Zanark/CompilerOTG');
  await expect(github).toHaveAttribute('rel', 'noopener noreferrer');
  for (const [width, height] of [[1440, 900], [320, 568], [900, 420]]) {
    await page.setViewportSize({ width, height });
    await expect(github).toBeVisible();
    await expect(github).toHaveCSS('border-radius', '0px');
    await page.getByRole('button', { name: 'Wrap editor lines', exact: true }).click();
    await page.getByRole('button', { name: 'Wrap console lines', exact: true }).click();
    const details = page.locator('#debugger-panel');
    if (!(await details.evaluate(element => (element as HTMLDetailsElement).open))) await details.locator('summary').click();
    await page.getByRole('button', { name: 'Wrap debugger lines', exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await github.focus();
  await expect(github).toBeFocused();
  await context.route('https://github.com/Zanark/CompilerOTG', route => route.fulfill({ contentType: 'text/html', body: '<title>Repository navigation fixture</title>' }));
  const opened = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  const popup = await opened;
  await popup.waitForURL('https://github.com/Zanark/CompilerOTG');
  expect(await popup.evaluate(() => window.opener)).toBeNull();
  await popup.close();
  await expect(page.locator('#editor')).toBeVisible();
});

test('workspace command palette searches actions, tabs and themes with keyboard and restores focus', async ({ page }) => {
  await page.goto('./');
  await source(page, 'console.log("kept");');
  await page.keyboard.press('Control+Shift+KeyP');
  const palette = page.getByRole('dialog', { name: 'Workspace command palette' });
  const search = page.getByRole('combobox', { name: 'Search workspace commands' });
  await expect(search).toBeFocused();
  await search.fill('new code');
  await expect(palette.getByRole('option').first()).toHaveAccessibleName('New code tab');
  await page.keyboard.press('Enter');
  await expect(palette).not.toBeVisible();
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(2);
  await page.keyboard.press('Control+Shift+KeyP');
  await search.fill('theme aurora');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'aurora');
  await page.keyboard.press('Control+Shift+KeyP');
  await search.fill('no-such-command');
  await expect(palette).toContainText('No matching commands.');
  await page.keyboard.press('Escape');
  await expect(palette).not.toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Editor content', exact: true })).toBeFocused();
  await tools(page, 'Recipes');
  await page.getByRole('button', { name: /Find a command/ }).click();
  await expect(page.locator('#workbench-dialog')).not.toBeVisible();
  await search.fill('switch to');
  await page.keyboard.press('ArrowDown');
  await expect(palette.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.locator('.view-lines')).toContainText('kept');
  await expect(page.getByRole('textbox', { name: 'Editor content', exact: true })).toBeVisible();
  await page.keyboard.press('Control+Shift+KeyP');
  await search.fill('font');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('slider', { name: 'Font size', exact: true })).toBeVisible();
});

test('source picker and drop open named tabs, preserve exact downloads, reject entire bad batches and reload', async ({ page }) => {
  await page.goto('./');
  await source(page, 'console.log("original");');
  await tools(page, 'Source files');
  await page.locator('#source-files').setInputFiles([file('first.py', 'print("one")\n'), file('second.js', 'console.log("two");\n')]);
  await expect(page.locator('#workbench-dialog')).not.toBeVisible();
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(3);
  await expect(page.locator('#filename')).toHaveText('second.js');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download current tab', exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toBe('second.js');
  expect(await readFile((await download.path())!, 'utf8')).toBe('console.log("two");\n');
  await page.reload();
  await expect(page.locator('#filename')).toHaveText('second.js');
  await tools(page, 'Source files');
  await page.locator('#source-files').setInputFiles([file('valid.lua', 'print(42)'), file('bad.txt', 'no')]);
  await expect(page.locator('#workbench-status')).toContainText('No files opened');
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(3);
  await page.locator('#source-files').setInputFiles(Array.from({ length: 17 }, (_, index) => file(`many-${index}.js`, '')));
  await expect(page.locator('#workbench-status')).toContainText('at most 16');
  await page.locator('#source-files').setInputFiles(Array.from({ length: 16 }, (_, index) => file(`large-${index}.js`, 'x'.repeat(128_000))));
  await expect(page.locator('#workbench-status')).toContainText('2 MB');
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(3);
  await page.locator('#source-files').setInputFiles([file('too-large.py', 'x'.repeat(128_001))]);
  await expect(page.locator('#workbench-status')).toContainText('limit');
  await page.locator('#source-files').setInputFiles([{ name: 'invalid.py', mimeType: 'text/plain', buffer: Buffer.from([255, 254, 255]) }]);
  await expect(page.locator('#workbench-status')).toContainText('No files opened');
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(3);
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(['print("dropped")\n'], 'dropped.lua', { type: 'text/plain' }));
    return data;
  });
  await page.locator('#editor-pane').dispatchEvent('dragover', { dataTransfer: transfer });
  await expect(page.locator('#editor-pane')).toHaveClass(/source-drop-active/);
  await page.locator('#editor-pane').dispatchEvent('drop', { dataTransfer: transfer });
  await expect(page.locator('#filename')).toHaveText('dropped.lua');
  await expect(page.locator('#notice')).toBeHidden();
  await expect(page.locator('#editor-pane')).not.toHaveClass(/source-drop-active/);
  await page.locator('#code-tabs [role="tab"]').first().click();
  await expect(page.locator('.view-lines')).toContainText('original');
});

test('a delayed source read cannot cross a project replacement or overwrite concurrent edits', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function () {
      if (this instanceof File && this.name === 'late.js') {
        return new Promise<ArrayBuffer>((resolve, reject) => {
          addEventListener('release-source', () => { void original.call(this).then(resolve, reject); }, { once: true });
        });
      }
      return original.call(this);
    };
  });
  await page.goto('./');
  await tools(page, 'Source files');
  await page.locator('#source-files').setInputFiles(file('late.js', 'console.log("late");'));
  await expect(page.locator('#workbench-status')).toHaveText('Reading source files...');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  const replacement = newWorkspace();
  replacement.documents.javascript.source = 'console.log("replacement");';
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(file('replacement.json', JSON.stringify(replacement)));
  await expect(page.locator('.view-lines')).toContainText('replacement');
  await page.evaluate(() => dispatchEvent(new Event('release-source')));
  await expect(page.locator('#notice')).toContainText('project changed');
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(1);
  await tools(page, 'Source files');
  await page.locator('#source-files').setInputFiles(file('late.js', 'console.log("late");'));
  await expect(page.locator('#workbench-status')).toHaveText('Reading source files...');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await source(page, 'console.log("concurrent edit");');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await page.evaluate(() => dispatchEvent(new Event('release-source')));
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(3);
  await expect(page.locator('#filename')).toHaveText('late.js');
  await page.locator('#code-tabs [role="tab"]').first().click();
  await expect(page.locator('.view-lines')).toContainText('concurrent edit');
});

test('checkpoints preview and restore all tabs, input and breakpoints without aliasing, with cancellation and deletion', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var value = 41;\nvalue++;\nconsole.log(value);');
  await page.getByLabel('Standard input supplied before execution', { exact: true }).fill('first input');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await page.getByRole('button', { name: 'New code tab', exact: true }).click();
  await source(page, 'console.log("second checkpoint");');
  await tools(page, 'Checkpoints');
  await page.getByLabel('Checkpoint name', { exact: true }).fill('Before refactor');
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await expect(page.getByLabel('Checkpoint source preview')).toHaveValue('console.log("second checkpoint");');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await source(page, 'console.log("changed");');
  await page.reload();
  await tools(page, 'Checkpoints');
  await expect(page.getByRole('combobox', { name: 'Saved checkpoints', exact: true }).locator('option')).toHaveCount(1);
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Restore project', exact: true }).click();
  await expect(page.locator('#workbench-dialog')).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Restore project', exact: true }).click();
  await expect(page.locator('.view-lines')).toContainText('second checkpoint');
  await page.locator('#code-tabs [role="tab"]').first().click();
  await expect(page.getByLabel('Standard input supplied before execution', { exact: true })).toHaveValue('first input');
  await expect(page.locator('#breakpoint-list button')).toHaveAttribute('aria-label', 'Remove breakpoint at line 2');
  await source(page, 'console.log("mutated after restoring");');
  await tools(page, 'Checkpoints');
  await page.getByRole('combobox', { name: 'Source preview', exact: true }).selectOption('primary');
  await expect(page.getByLabel('Checkpoint source preview')).toHaveValue(/value = 41/);
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Delete selected', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Restore project', exact: true })).toBeEnabled();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Delete selected', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Restore project', exact: true })).toBeDisabled();
});

test('checkpoint capacity never evicts a save and empty workspaces restore through reload', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Close tab 1', exact: true }).click();
  await expect(page.locator('#empty-editor')).toBeVisible();
  await tools(page, 'Checkpoints');
  for (let index = 0; index < 6; index++) {
    await page.getByLabel('Checkpoint name', { exact: true }).fill(`Empty ${index + 1}`);
    await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  }
  const saved = page.getByRole('combobox', { name: 'Saved checkpoints', exact: true }).locator('option');
  const identities = await saved.evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  await page.getByLabel('Checkpoint name', { exact: true }).fill('Must not evict');
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await expect(page.locator('#workbench-status')).toContainText('Six checkpoints are already saved');
  expect(await saved.evaluateAll(options => options.map(option => (option as HTMLOptionElement).value))).toEqual(identities);
  await page.getByRole('button', { name: 'Source files', exact: true }).click();
  await page.locator('#source-files').setInputFiles(file('scratch.js', ''));
  await expect(page.locator('#filename')).toHaveText('scratch.js');
  await tools(page, 'Checkpoints');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Restore project', exact: true }).click();
  await expect(page.locator('#empty-editor')).toBeVisible();
  await page.reload();
  await expect(page.locator('#empty-editor')).toBeVisible();
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(0);
  await tools(page, 'Checkpoints');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Clear history', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Restore project', exact: true })).toBeDisabled();
});

test('editor view settings change actual rendering, persist, reset and never rewrite source', async ({ page }) => {
  await page.goto('./');
  const program = `console.log("${'x'.repeat(240)}");`;
  await source(page, program);
  await tools(page, 'Editor settings');
  await page.getByLabel('Font size', { exact: false }).focus();
  await page.keyboard.press('Home');
  for (let step = 0; step < 7; step++) await page.keyboard.press('ArrowRight');
  await page.getByRole('combobox', { name: 'Word wrapping', exact: true }).selectOption('on');
  await page.getByRole('combobox', { name: 'Minimap', exact: true }).selectOption('on');
  await page.getByRole('combobox', { name: 'Whitespace', exact: true }).selectOption('on');
  await page.getByRole('combobox', { name: 'Line numbers', exact: true }).selectOption('relative');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await expect(page.locator('.view-lines')).toHaveCSS('font-size', '18px');
  await expect.poll(() => page.locator('.view-line').count()).toBeGreaterThan(1);
  expect(await page.locator('.minimap').evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(0);
  await page.reload();
  await expect(page.locator('.view-lines')).toHaveCSS('font-size', '18px');
  await tools(page, 'Editor settings');
  await expect(page.getByRole('combobox', { name: 'Word wrapping', exact: true })).toHaveValue('on');
  await expect(page.getByRole('combobox', { name: 'Minimap', exact: true })).toHaveValue('on');
  await expect(page.getByRole('combobox', { name: 'Whitespace', exact: true })).toHaveValue('on');
  await expect(page.getByRole('combobox', { name: 'Line numbers', exact: true })).toHaveValue('relative');
  await page.getByRole('button', { name: 'Reset view settings', exact: true }).click();
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await expect(page.locator('.view-lines')).toHaveCSS('font-size', '14px');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.javascript.source)).toBe(program);
  expect(await page.evaluate(() => localStorage.getItem('cotg.editor.v1'))).toBeNull();
});

test('corrupt local stores stay protected until explicit reset; quota failures are visible and preserve code', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cotg.editor.v1', '{broken');
    localStorage.setItem('cotg.checkpoints.v1', '{broken');
  });
  await page.goto('./');
  await expect(page.locator('#notice')).toContainText('Existing data was preserved');
  await tools(page, 'Checkpoints');
  await page.getByLabel('Checkpoint name', { exact: true }).fill('Protected');
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await expect(page.locator('#workbench-status')).toContainText('unreadable data is protected');
  expect(await page.evaluate(() => localStorage.getItem('cotg.checkpoints.v1'))).toBe('{broken');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Clear history', exact: true }).click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'cotg.checkpoints.v1') throw new DOMException('Test quota exhausted', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await expect(page.locator('#workbench-status')).toContainText('Test quota exhausted');
  await expect(page.getByRole('button', { name: 'Restore project', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Editor settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset view settings', exact: true }).click();
  await page.getByRole('combobox', { name: 'Word wrapping', exact: true }).selectOption('on');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cotg.editor.v1')!).wordWrap)).toBe(true);
});

test('debugging locks recipe/source/restore mutations without disabling view settings', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var count = 6;\ncount++;\nconsole.log(count);');
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await tools(page, 'Checkpoints');
  await page.getByLabel('Checkpoint name', { exact: true }).fill('Before debugging');
  await page.getByRole('button', { name: 'Save checkpoint', exact: true }).click();
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 2');
  await tools(page, 'Recipes');
  await page.getByRole('button', { name: 'Open Array pipeline', exact: true }).click();
  await expect(page.locator('#workbench-status')).toContainText('Finish debugging');
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Source files', exact: true }).click();
  await page.locator('#source-files').setInputFiles(file('blocked.js', 'console.log(99);'));
  await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Checkpoints', exact: true }).click();
  await page.getByRole('button', { name: 'Restore project', exact: true }).click();
  await expect(page.locator('#workbench-status')).toContainText('Finish debugging');
  await page.getByRole('button', { name: 'Editor settings', exact: true }).click();
  await page.getByRole('combobox', { name: 'Word wrapping', exact: true }).selectOption('on');
  await page.getByRole('button', { name: 'Close workspace tools', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 2');
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('workbench and palette stay square, scrollable and keyboard-accessible on narrow screens', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./');
  for (const theme of ['aurora', 'glacier']) {
    await page.getByLabel('Code editor theme', { exact: true }).selectOption(theme);
    const colors = await page.locator('#run').evaluate(button => {
      const style = getComputedStyle(button);
      return { background: style.backgroundColor, foreground: style.color };
    });
    await tools(page, 'Recipes');
    for (const [section, label] of [['Recipes', 'Open Array pipeline'], ['Checkpoints', 'Save checkpoint'], ['Source files', 'Choose source files']]) {
      await page.getByRole('button', { name: section, exact: true }).click();
      const button = page.getByRole('button', { name: label, exact: true });
      await expect(button).toHaveCSS('background-color', colors.background);
      await expect(button).toHaveCSS('color', colors.foreground);
    }
    await page.getByRole('button', { name: 'Recipes', exact: true }).click();
    const dialog = page.locator('#workbench-dialog');
    await expect(dialog).toHaveCSS('border-radius', '0px');
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect((await dialog.boundingBox())!.x).toBeGreaterThanOrEqual(0);
    await page.getByLabel('Search recipes', { exact: true }).fill('nothing-matches');
    await expect(page.locator('#recipe-list')).toHaveText(/No matching recipes/);
    await page.getByLabel('Search recipes', { exact: true }).fill('');
    await page.screenshot({ path: info.outputPath(`${theme}-mobile-tools.png`) });
    await page.keyboard.press('Control+Shift+KeyP');
    await expect(page.getByRole('combobox', { name: 'Search workspace commands' })).toBeFocused();
    await expect(page.locator('#command-dialog')).toHaveCSS('border-radius', '0px');
    expect(await page.locator('#command-dialog').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

for (const recipe of recipes) {
  test(`recipe ${recipe.language}: ${recipe.title} opens safely${recipe.expected === undefined ? ' and stays editor-only' : ' and actually executes'}`, async ({ page }) => {
    await page.goto('./');
    await source(page, 'console.log("original stays");');
    await tools(page, 'Recipes');
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption(recipe.language);
    await page.getByRole('button', { name: `Open ${recipe.title}`, exact: true }).click();
    await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(2);
    await expect(page.getByLabel('Programming language', { exact: true })).toHaveValue(recipe.language);
    if (recipe.expected === undefined) {
      await expect(page.getByRole('button', { name: 'Run code', exact: true })).toBeDisabled();
    } else {
      await page.getByRole('button', { name: 'Run code', exact: true }).click();
      await expect(page.locator('#run-state')).toHaveText('Exited with code 0', { timeout: 245_000 });
      await expect(page.getByLabel('Program output', { exact: true })).toContainText(recipe.expected);
      if (recipe.language === 'sql') await expect(page.getByLabel('Program output', { exact: true })).toContainText('Lin');
    }
    await page.locator('#code-tabs [role="tab"]').first().click();
    await expect(page.locator('.view-lines')).toContainText('original stays');
  });
}

import { test, expect, type Page } from '@playwright/test';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
}
async function breakpoint(page: Page, line: number) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+Home');
  for (let i = 1; i < line; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('F9');
  await expect(page.getByRole('button', { name: `Remove breakpoint at line ${line}` })).toBeVisible();
}
test('minimal square glass workspace uses canonical palettes and accessible help', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await expect(page.locator('.intro, .details, footer, .workspace-meta')).toHaveCount(0);
  await expect(page.locator('#save-state')).not.toBeVisible();
  await expect(page.locator('#runtime')).not.toBeVisible();
  await expect(page.getByText('Small workspace. Real possibilities.', { exact: true })).toHaveCount(0);
  const navbar = await page.locator('.topbar').boundingBox();
  const workspace = await page.locator('.workspace').boundingBox();
  expect(navbar!.width).toBeCloseTo(workspace!.width, 1);
  expect(navbar!.height).toBe(46);
  for (const [theme, background, surface, ink] of [
    ['dark', '#000f13', '#001e26', '#93a1a1'], ['light', '#f3f2e9', '#e3ece7', '#405c55'],
  ]) {
    if (theme === 'light') await page.getByRole('button', { name: 'Switch to light theme' }).click();
    expect(await page.evaluate(() => {
      const css = getComputedStyle(document.documentElement);
      return ['--background', '--surface', '--ink'].map(name => css.getPropertyValue(name).trim());
    })).toEqual([background, surface, ink]);
    expect(await page.locator('.workspace, .topbar, select, #run, #theme, .theme-scene, textarea').evaluateAll(elements =>
      elements.every(element => getComputedStyle(element).borderRadius === '0px'))).toBe(true);
    await expect(page.locator('.workspace')).toHaveCSS('backdrop-filter', 'none');
    for (const pane of ['.editor-column', '.io-column']) await expect(page.locator(pane)).toHaveCSS('backdrop-filter', /blur/);
    await expect(page.locator('.monaco-editor')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect(await page.locator('#editor').evaluate(element => getComputedStyle(element).getPropertyValue('--code-background').trim()))
      .toBe(theme === 'dark' ? '#000f13' : '#fcfaf2');
    const keyword = () => page.locator('.view-line').first().locator('span').evaluateAll(elements => {
      const token = elements.find(element => !element.childElementCount && element.textContent === 'const');
      return token ? getComputedStyle(token).color : null;
    });
    await expect.poll(keyword).toBe(theme === 'dark' ? 'rgb(0, 165, 145)' : 'rgb(8, 116, 96)');
    await page.screenshot({ path: info.outputPath(`coastal-${theme}.png`), fullPage: true, animations: 'disabled' });
  }
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#help-dialog #save-state')).toBeVisible();
  await expect(page.locator('#help-dialog #save-state')).toHaveText('Saved on this device');
  await expect(page.locator('#help-dialog #runtime')).toContainText('QuickJS');
  await expect(page.getByRole('dialog')).toContainText('Do not run untrusted code');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Help', exact: true })).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('coastal-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 640 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('sunrise/sunset preserves interrupted orbit, preference and reduced motion', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  const before = await page.locator('.theme-orbit').evaluate(element => {
    const animation = element.getAnimations()[0];
    animation.pause();
    animation.currentTime = 500;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return [matrix.a, matrix.b];
  });
  expect(before[1]).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  const after = await page.locator('.theme-orbit').evaluate(element => {
    const animation = element.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    return [matrix.a, matrix.b];
  });
  expect(after[0]).toBeCloseTo(before[0], 3);
  expect(after[1]).toBeCloseTo(before[1], 3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  expect(await page.locator('.theme-orbit').evaluate(element => element.getAnimations().length)).toBe(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
});
test('real breakpoint, live locals, step into and continue use the isolated source', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var total = 2;\nfunction add(n) {\n  var local = n + 3;\n  return local;\n}\ntotal = add(total);\nconsole.log(total);');
  await breakpoint(page, 3);
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 3');
  await expect(page.locator('#variables')).toContainText('n2');
  await expect(page.locator('#variables')).toContainText('localundefined');
  await expect(page.getByLabel('Program output')).toHaveText('');
  await expect(page.getByLabel('Programming language')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reset example' })).toBeDisabled();
  await page.getByRole('button', { name: 'Step into' }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 4');
  await expect(page.locator('#variables')).toContainText('local5');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output')).toHaveText('5\n');
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByLabel('Programming language')).toBeEnabled();
});
test('TypeScript original source maps and breakpoints persist through edits, import and reload', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Programming language').selectOption('typescript');
  await source(page, 'interface Item { n: number }\nconst value: Item = { n: 1 };\nvalue.n += 2;\nconsole.log(value.n);');
  await breakpoint(page, 3);
  await page.keyboard.press('Control+Home');
  await page.keyboard.insertText('// inserted\n');
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 4' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project' }).click();
  const file = await (await download).path();
  await page.getByRole('button', { name: 'Remove breakpoint at line 4' }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles(file!);
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 4' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 4');
  await expect(page.locator('#variables')).toContainText('n: 1');
  await page.getByRole('button', { name: 'Step into' }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 5');
  await expect(page.locator('#variables')).toContainText('n: 3');
  await page.getByRole('button', { name: /Stop/ }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
});
test('debug Pause and Stop interrupt a busy loop, reject unsupported programs and recover', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var n = 0;\nwhile (true) { n++; }');
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 1');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('#run-state')).toContainText('Paused at line');
  await expect(page.locator('#variables')).toContainText('n');
  await page.getByRole('button', { name: /Stop/ }).click();
  await expect(page.locator('#run-state')).toHaveText('Stopped');
  await source(page, 'async function test() { return 1; }');
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('synchronous');
  await page.getByLabel('Programming language').selectOption('python');
  await expect(page.getByRole('button', { name: 'Debug', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Toggle breakpoint at cursor' })).toBeDisabled();
  await page.getByLabel('Programming language').selectOption('javascript');
  await source(page, 'console.log("recovered");');
  await page.getByRole('button', { name: /Run code/ }).click();
  await expect(page.getByLabel('Program output')).toContainText('recovered');
});
test('debug timeout excludes inspection but remains cumulative across resumes', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await source(page, 'var n = 0;\nwhile (true) { n++; }');
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 1');
  await page.clock.fastForward(30_000);
  await expect(page.locator('#run-state')).toHaveText('Paused at line 1');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Running on your device…');
  await page.clock.fastForward(8_000);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('#run-state')).toContainText('Paused at line');
  await page.clock.fastForward(30_000);
  await expect(page.locator('#run-state')).toContainText('Paused at line');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Running on your device…');
  await page.clock.fastForward(8_000);
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('15 seconds of active execution');
  await expect(page.locator('iframe')).toHaveCount(0);
});
test('clicking the glyph gutter sets a real breakpoint before that line runs', async ({ page }) => {
  await page.goto('./');
  await source(page, 'var count = 1;\ncount += 1;\nconsole.log(count);');
  const box = await page.locator('#editor').boundingBox();
  await page.mouse.click(box!.x + 8, box!.y + 22 + 24 + 12);
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 2');
  await expect(page.locator('#variables')).toContainText('count1');
  await page.getByRole('button', { name: 'Step into' }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 3');
  await expect(page.locator('#variables')).toContainText('count2');
  await page.getByRole('button', { name: /Stop/ }).click();
});

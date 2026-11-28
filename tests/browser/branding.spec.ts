import { test, expect } from '@playwright/test';
import { newWorkspace } from '../../src/workspace.ts';

test('CompilerOTG branding preserves existing workspace data and portable projects', async ({ page }, info) => {
  const saved = newWorkspace();
  saved.editorTheme = 'plum';
  saved.documents.javascript = {
    source: 'const message = "saved café";\nconsole.log(message);',
    stdin: 'existing input', breakpoints: [2],
  };
  await page.addInitScript(value => localStorage.setItem('cotg.workspace.v1', JSON.stringify(value)), saved);
  await page.goto('./');
  await expect(page).toHaveTitle('CompilerOTG');
  const brand = page.getByRole('link', { name: 'CompilerOTG home' });
  await expect(brand).toBeVisible();
  await expect(brand).toHaveText('CompilerOTG');
  expect(await brand.locator('img').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
  await expect(page.getByLabel('Code editor theme', { exact: true })).toHaveValue('plum');
  await expect(page.getByLabel('Standard input supplied before execution')).toHaveValue('existing input');
  await page.locator('#debugger-panel').evaluate((element: HTMLDetailsElement) => { element.open = true; });
  await expect(page.getByRole('button', { name: 'Remove breakpoint at line 2' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export project', exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('compilerotg.json');
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const exported = JSON.parse(Buffer.concat(chunks).toString());
  expect(exported.documents.javascript).toEqual(saved.documents.javascript);
  expect(exported.editorTheme).toBe('plum');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles((await file.path())!);
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output')).toHaveText('saved café\n');
  await page.screenshot({ path: info.outputPath('compilerotg-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 320, height: 844 });
  await expect(brand).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('compilerotg-mobile.png'), fullPage: true });
});

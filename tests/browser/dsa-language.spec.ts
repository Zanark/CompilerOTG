import { test, expect, type Page } from '@playwright/test';
import { conceptFamilies, conceptProgram, languageConcepts, languageConcept, languageConceptText } from '../../src/dsa-language-concepts.ts';
import { dsaCatalogue } from '../../src/dsa-catalogue.ts';
import { dsaVariant } from '../../src/dsa-variants.ts';
import { languageFor, type LanguageId } from '../../src/languages.ts';

async function source(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+KeyA');
  await page.keyboard.insertText(text);
  await page.keyboard.press('Escape');
}
async function pattern(page: Page, id: string) {
  await page.locator('#dsa-tab-browse').click();
  await page.locator('#dsa-search').fill(id);
  await page.locator('#dsa-results').getByRole('button', { name: dsaCatalogue.find(item => item.id === id)!.title, exact: true }).click();
  await page.locator('#dsa-tab-learn').click();
  await page.locator('#dsa-lesson').selectOption('language');
}
async function readLesson(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
  let text = '';
  for (let count = 0; count < 300; count++) {
    const field = page.locator('#dsa-language-text');
    text += await field.inputValue();
    const geometry = await field.evaluate(node => ({ width: node.clientWidth, height: node.clientHeight, scrollWidth: node.scrollWidth, scrollHeight: node.scrollHeight }));
    expect(geometry.scrollHeight).toBeLessThanOrEqual(geometry.height + 1);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width + 1);
    if (await page.locator('#dsa-lesson-next').isDisabled()) return text;
    await page.locator('#dsa-lesson-next').click();
  }
  throw new Error('Language lesson did not terminate');
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }]) {
  test(`language behavior follows the active language, preserves complete pages/copy and never changes code at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async (value: string) => { document.documentElement.dataset.copiedLanguageExample = value; },
      } });
    });
    await page.goto('./');
    if (viewport.width === 320) await page.getByLabel('Code editor theme', { exact: true }).selectOption('plum-light');
    await source(page, 'console.log("keep this program");');
    await page.locator('#stdin').fill('keep this input');
    await page.locator('#dsa').click();
    await page.locator('#dsa-filters-toggle').click();
    await page.locator('#dsa-ready').uncheck();
    await page.locator('#dsa-filters-close').click();
    for (const language of Object.keys(languageConcepts) as LanguageId[]) {
      if (viewport.width < 1150) await page.locator('#workspace-view').getByRole('tab', { name: 'Editor', exact: true }).click();
      await page.getByLabel('Programming language', { exact: true }).selectOption(language);
      if (viewport.width < 1150) await page.locator('#workspace-view').getByRole('tab', { name: 'Library', exact: true }).click();
      await pattern(page, 'set');
      const item = dsaCatalogue.find(item => item.id === 'set')!;
      expect(await readLesson(page)).toBe(languageConceptText('set', item.title, language, !!dsaVariant('set', language)));
      await expect(page.locator('.dsa-language-actions a')).toHaveAttribute('href', languageConcept('set', language).reference);
      await page.locator('#dsa-language-copy').click();
      await expect(page.locator('html')).toHaveAttribute('data-copied-language-example', languageConcept('set', language).source);
    }
    if (viewport.width < 1150) await page.locator('#workspace-view').getByRole('tab', { name: 'Editor', exact: true }).click();
    await page.getByLabel('Programming language', { exact: true }).selectOption('javascript');
    if (viewport.width < 1150) await page.locator('#workspace-view').getByRole('tab', { name: 'Library', exact: true }).click();
    await page.locator('#dsa-close').click();
    await expect(page.locator('.view-lines')).toContainText('keep this program');
    await expect(page.locator('#stdin')).toHaveValue('keep this input');
    await expect(page.locator('#code-tabs [role="tab"]')).toHaveCount(1);
    await expect(page.getByLabel('Program output', { exact: true })).not.toContainText('set:');
  });
}

for (const language of Object.keys(languageConcepts).filter(value => value !== 'java') as LanguageId[]) {
  test(`all nine language-behavior examples execute through the actual ${language} provider`, async ({ page }) => {
    await page.goto('./');
    const concepts = conceptFamilies.map(family => languageConcepts[language][family]);
    const name = `concepts.${languageFor(language).file.split('.').at(-1)}`;
    await page.locator('#source-files').setInputFiles({
      name, mimeType: 'text/plain', buffer: Buffer.from(conceptProgram(language, concepts.map(item => item.snippet))),
    });
    await expect(page.getByLabel('Programming language', { exact: true })).toHaveValue(language);
    await expect(page.locator('#filename')).toHaveText(name);
    await page.locator('#run').click();
    await expect(page.locator('#run-state')).toHaveText(/^Exited with code \d+$/, { timeout: 245_000 });
    expect(await page.locator('#run-state').textContent(), await page.getByLabel('Program output', { exact: true }).innerText()).toBe('Exited with code 0');
    for (const observation of concepts.flatMap(item => item.expected.split('\n'))) {
      await expect(page.getByLabel('Program output', { exact: true })).toContainText(observation);
    }
    await expect(page.locator('#run')).toBeEnabled();
  });
}

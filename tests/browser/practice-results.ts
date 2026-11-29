import type { Page } from '@playwright/test';

export async function readPracticeResult(page: Page) {
  const settle = () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  await settle();
  while (await page.locator('#practice-page-prev').isEnabled()) {
    await page.locator('#practice-page-prev').click();
    await settle();
  }
  let text = '';
  for (;;) {
    text += await page.locator('#practice-output').inputValue();
    if (await page.locator('#practice-page-next').isDisabled()) return text;
    await page.locator('#practice-page-next').click();
    // ResizeObserver must finish before joining slices from the rendered pages.
    await settle();
  }
}

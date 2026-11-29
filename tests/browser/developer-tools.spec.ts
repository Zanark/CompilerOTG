import { test, expect, type Page } from '@playwright/test';

async function open(page: Page, name: string) {
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill(name);
  await page.keyboard.press('Enter');
  await expect(page.locator('#practice-dialog')).toBeVisible();
}
async function completeResult(page: Page) {
  while (await page.locator('#practice-page-prev').isEnabled()) await page.locator('#practice-page-prev').click();
  let text = '';
  for (;;) {
    text += await page.locator('#practice-output').inputValue();
    if (await page.locator('#practice-page-next').isDisabled()) return text;
    await page.locator('#practice-page-next').click();
  }
}
async function configure(page: Page) { await page.locator('#practice-tab-configure').click(); }

test('pasted-output diff preserves exact whitespace, aligns changed lines and copies every page', async ({ page }) => {
  await page.goto('./');
  await open(page, 'Output difference inspector');
  const left = 'one\ntwo\nthree\r\n', right = 'one\ninsert\ntwo\nthree\n';
  await page.locator('#practice-diff-form').selectOption('json-string');
  await page.locator('#practice-diff-left').fill(JSON.stringify(left));
  await page.locator('#practice-diff-side').selectOption('right');
  await page.locator('#practice-diff-right').fill(JSON.stringify(right));
  await page.locator('#practice-run').click();
  const text = await completeResult(page), diff = JSON.parse(text);
  expect(diff.equal).toBe(false);
  expect(diff.lines.some((row: { kind: string; text: string }) => row.kind === 'added' && row.text === 'insert')).toBe(true);
  expect(diff.lines.some((row: { kind: string; text: string }) => row.kind === 'removed' && row.text === 'three\r')).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (value: string) => { (window as Window & { copiedResult?: string }).copiedResult = value; },
    } });
  });
  await page.locator('#practice-copy').click();
  expect(await page.evaluate(() => (window as Window & { copiedResult?: string }).copiedResult)).toBe(text);
  await configure(page);
  await page.locator('#practice-diff-form').selectOption('text');
  await page.locator('#practice-diff-right').fill('42');
  await page.locator('#practice-diff-side').selectOption('left');
  await page.locator('#practice-diff-left').fill('42   \n');
  await page.locator('#practice-diff-comparison').selectOption('final-whitespace');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Outputs match');
});

test('bit and counting calculators retain exact digits and show actionable validation errors', async ({ page }) => {
  await page.goto('./'); await open(page, 'Exact integer and bit lab');
  await page.locator('#practice-run').click();
  const bits = JSON.parse(await completeResult(page));
  expect(bits.a.unsigned).toBe('18446744073709551615');
  expect(bits.a.signed).toBe('-1'); expect(bits.sum.unsigned).toBe('0');
  await configure(page);
  await page.locator('#practice-bits-a').fill('1e10');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toHaveClass('failed');
  await page.locator('#practice-tool').selectOption('counting');
  await page.locator('#practice-run').click();
  expect(JSON.parse(await completeResult(page)).exact).toBe('100891344545564193334812497256');
  await configure(page);
  await page.locator('#practice-counting-kind').selectOption('catalan');
  await expect(page.locator('#practice-counting-k')).toBeDisabled();
  await page.locator('#practice-counting-n').fill('10');
  await page.locator('#practice-run').click();
  expect(JSON.parse(await completeResult(page)).exact).toBe('16796');
});

test('Unicode exposes actual clusters and encodings and copies deliberate normalization only', async ({ page }) => {
  await page.goto('./'); await open(page, 'Unicode string inspector');
  await page.locator('#practice-unicode-text').fill('e\u0301\u{1f469}\u200d\u{1f4bb}');
  await page.locator('#practice-run').click();
  const result = JSON.parse(await completeResult(page));
  expect([result.graphemeCount, result.codePointCount, result.utf16Units, result.utf8ByteCount]).toEqual([2, 5, 7, 14]);
  await configure(page); await page.locator('#practice-unicode-form').selectOption('NFC');
  await page.locator('#practice-unicode-text').fill('e\u0301'); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue('\u00e9');
});

test('graph workbench retains multigraph topology and outputs usable adjacency or judge-style input', async ({ page }) => {
  await page.goto('./'); await open(page, 'Graph data workbench');
  await page.locator('#practice-graph-vertices').fill('3');
  await page.locator('#practice-graph-edges').fill('[[0,1],[0,1],[1,1]]');
  await page.locator('#practice-run').click();
  const analysis = JSON.parse(await completeResult(page));
  expect(analysis.degree).toEqual([2, 4, 0]); expect(analysis.components).toEqual([[0, 1], [2]]);
  expect(analysis.cyclic).toBe(true);
  await configure(page); await page.locator('#practice-graph-format').selectOption('adjacency');
  await page.locator('#practice-run').click();
  expect(JSON.parse(await completeResult(page))).toEqual([[1, 1], [0, 0, 1, 1], []]);
  await configure(page); await page.locator('#practice-graph-format').selectOption('edge-list');
  await page.locator('#practice-run').click();
  expect(await completeResult(page)).toBe('3 3\n0 1\n0 1\n1 1\n');
});

test('JSON Pointer selects escaped own keys, discovers child paths and rejects inherited properties', async ({ page }) => {
  await page.goto('./'); await open(page, 'JSON Pointer query lab');
  await page.locator('#practice-pointer-json').fill('{"a/b":{"~m":[{"__proto__":"own"}]}}');
  await page.locator('#practice-pointer').fill('/a~1b/~0m/0/__proto__');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-output')).toHaveValue('"own"');
  await configure(page); await page.locator('#practice-pointer').fill('');
  await page.locator('#practice-pointer-output').selectOption('children'); await page.locator('#practice-run').click();
  expect(JSON.parse(await completeResult(page))).toEqual([{ pointer: '/a~1b', type: 'object' }]);
  await configure(page); await page.locator('#practice-pointer').fill('/constructor');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('existing own value');
});

test('actual browser WebCrypto verifies known digests and keeps text whitespace significant', async ({ page }) => {
  await page.goto('./'); await open(page, 'Text digest and verification');
  const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  await page.locator('#practice-digest-expected').fill(expected.toUpperCase());
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('Expected digest matches');
  expect(await completeResult(page)).toBe(expected);
  await configure(page); await page.locator('#practice-digest-text').fill('abc\n');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('does not match');
  await expect(page.locator('#practice-status')).toHaveClass('failed');
  await configure(page); await page.locator('#practice-digest-expected').fill('bad hex');
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('64 hexadecimal');
});

test('cancelled digest completion cannot overwrite a newer operation or a reopened tool', async ({ page }) => {
  await page.goto('./'); await open(page, 'Text digest and verification');
  await page.evaluate(() => {
    const original = crypto.subtle.digest.bind(crypto.subtle), releases: (() => void)[] = [];
    const state = { releases, completed: 0 };
    (window as Window & { digestTest?: typeof state }).digestTest = state;
    crypto.subtle.digest = (...args: Parameters<SubtleCrypto['digest']>) => new Promise((resolve, reject) => {
      releases.push(() => { void original(...args).then(value => { resolve(value); state.completed++; }, reject); });
    });
  });
  const release = () => page.evaluate(() => {
    (window as Window & { digestTest: { releases: (() => void)[] } }).digestTest.releases.shift()!();
  });
  await page.locator('#practice-run').click(); await page.locator('#practice-cancel').click();
  await page.locator('#practice-digest-text').fill(''); await page.locator('#practice-run').click();
  await release();
  await expect.poll(() => page.evaluate(() => (window as Window & { digestTest: { completed: number } }).digestTest.completed)).toBe(1);
  await expect(page.locator('#practice-tool')).toBeDisabled();
  await expect(page.locator('#practice-status')).toContainText('Computing');
  await release();
  await expect(page.locator('#practice-status')).toContainText('0 UTF-8 bytes');
  expect(await completeResult(page)).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  await configure(page); await page.locator('#practice-run').click();
  await page.locator('#practice-close').click(); await open(page, 'JSON Pointer query lab');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-output')).toHaveValue('"Ada"');
  await release();
  await expect.poll(() => page.evaluate(() => (window as Window & { digestTest: { completed: number } }).digestTest.completed)).toBe(3);
  await expect(page.locator('#practice-output')).toHaveValue('"Ada"');
});

test('CSV/TSV conversion handles quoted multiline data and preserves strings and headers', async ({ page }) => {
  await page.goto('./'); await open(page, 'CSV and TSV converter');
  await page.locator('#practice-table-text').fill('name,note\nAda,"quoted, ""text""\nnext"\nBob,0042');
  await page.locator('#practice-table-layout').selectOption('objects');
  await page.locator('#practice-run').click();
  const json = await completeResult(page);
  expect(JSON.parse(json)).toEqual([{ name: 'Ada', note: 'quoted, "text"\nnext' }, { name: 'Bob', note: '0042' }]);
  await configure(page); await page.locator('#practice-table-direction').selectOption('from-json');
  await page.locator('#practice-table-delimiter').selectOption('tab');
  await page.locator('#practice-table-text').fill(json); await page.locator('#practice-run').click();
  expect(await completeResult(page)).toBe('name\tnote\nAda\t"quoted, ""text""\nnext"\nBob\t0042');
  await configure(page); await page.locator('#practice-table-direction').selectOption('to-json');
  await page.locator('#practice-table-text').fill('duplicate\tduplicate\n1\t2'); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('unique');
});

test('complexity planner distinguishes explicit budgets from measured performance and handles extreme n', async ({ page }) => {
  await page.goto('./'); await open(page, 'Complexity budget planner');
  await page.locator('#practice-run').click();
  const plan = JSON.parse(await completeResult(page));
  expect(plan.arrayPayloadBytes).toBe('8000');
  expect(plan.growth.map((row: { largestPositiveInputWithinSearch: number }) => row.largestPositiveInputWithinSearch)).toEqual([1000000, 62500, 1000, 100, 19, 9]);
  await configure(page); await page.locator('#practice-budget-n').fill('1000000000');
  await page.locator('#practice-run').click();
  expect(JSON.parse(await completeResult(page)).growth[5].operations).toBe('>1000000');
  await expect(page.locator('#practice-status')).toContainText('not inferred code complexity');
});

test('every old/new tool and launcher page fits short/narrow screens with dismissible help', async ({ page }) => {
  await page.goto('./'); await open(page, 'Output difference inspector');
  const tools = await page.locator('#practice-tool option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  for (const viewport of [{ width: 320, height: 568 }, { width: 900, height: 420 }]) {
    await page.setViewportSize(viewport);
    for (const tool of tools) {
      await page.locator('#practice-tool').selectOption(tool);
      expect(await page.locator('#practice-dialog').evaluate(dialog => {
        const bounds = dialog.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight
          && dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight;
      }), `${tool} at ${viewport.width}x${viewport.height}`).toBe(true);
    }
    await page.locator('#practice-help').click();
    await expect(page.locator('#practice-explanation')).toBeVisible();
    await page.locator('#practice-help-close').click();
    await expect(page.locator('#practice-explanation')).toBeHidden();
  }
  await page.locator('#practice-close').click();
  for (const viewport of [{ width: 320, height: 568 }, { width: 900, height: 420 }]) {
    await page.setViewportSize(viewport); await page.locator('#workbench').click();
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    while (await page.locator('#practice-tools-prev').isEnabled()) await page.locator('#practice-tools-prev').click();
    for (;;) {
      expect(await page.locator('#workbench-dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth && dialog.scrollHeight <= dialog.clientHeight)).toBe(true);
      if (await page.locator('#practice-tools-next').isDisabled()) break;
      await page.locator('#practice-tools-next').click();
    }
    await page.keyboard.press('Escape');
  }
});

test('inspection tools work for editor-only Java without starting runtimes or changing program/input', async ({ page }) => {
  await page.goto('./'); await page.locator('#language').selectOption('java');
  await page.locator('#stdin').fill('preserve input');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.java.stdin)).toBe('preserve input');
  const before = await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'));
  await open(page, 'Exact integer and bit lab');
  for (const tool of ['output-diff', 'bits', 'unicode', 'counting', 'graph-data', 'json-pointer', 'digest', 'table', 'budget']) {
    await page.locator('#practice-tool').selectOption(tool); await expect(page.locator('#practice-run')).toBeEnabled();
    await page.locator('#practice-run').click();
    if (tool === 'digest') await expect(page.locator('#practice-status')).toContainText('Digest ready');
    await expect(page.locator('#practice-tab-results')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('iframe')).toHaveCount(0);
  }
  await page.locator('#practice-close').click();
  await expect(page.locator('#stdin')).toHaveValue('preserve input');
  expect(await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'))).toBe(before);
});

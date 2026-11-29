import { test, expect, type Page } from '@playwright/test';
import { readPracticeResult as result } from './practice-results.ts';

async function open(page: Page, title: string) {
  await page.keyboard.press('Control+Shift+P');
  await page.locator('#command-search').fill(title); await page.keyboard.press('Enter');
  await expect(page.locator('#practice-dialog')).toBeVisible();
}
async function configure(page: Page) { await page.locator('#practice-tab-configure').click(); }
async function run(page: Page) {
  await page.locator('#practice-run').click();
  await expect(page.locator('#practice-tab-results')).toHaveAttribute('aria-selected', 'true');
  return result(page);
}

test('Markdown packages the actual selection with a safe language fence and complete copy without editing source', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator.clipboard, 'writeText', { value: async (text: string) => { (window as Window & { copied?: string }).copied = text; } }));
  await page.goto('./');
  const first = 'const fence = "````";', source = first + '\nconsole.log(fence);';
  await page.getByRole('textbox', { name: 'Editor content', exact: true }).focus();
  await page.keyboard.press('Control+a'); await page.keyboard.insertText(source);
  await page.keyboard.press('Control+Home'); await page.keyboard.press('Shift+End');
  await open(page, 'Markdown code packaging');
  const packaged = await run(page);
  expect(packaged).toBe(`\`\`\`\`\`javascript\n${first}\n\`\`\`\`\``);
  await page.locator('#practice-copy').click();
  expect(await page.evaluate(() => (window as Window & { copied?: string }).copied)).toBe(packaged);
  await page.locator('#practice-close').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.javascript.source)).toBe(source);
});

test('HTTP builder generates three correctly quoted client recipes but never sends the submitted request', async ({ page }) => {
  let requests = 0;
  await page.route('https://example.com/**', async route => { requests++; await route.abort(); });
  await page.goto('./'); await open(page, 'HTTP request recipe builder');
  await page.locator('#practice-http-json').fill(JSON.stringify({ url: 'https://example.com/api?tag=a&tag=b', method: 'POST', headers: { 'X-Test': "it's literal" }, body: "synthetic \u00e9\n'$(literal)'" }));
  expect(await run(page)).toContain('"body": "synthetic \u00e9\\n\'$(literal)\'"');
  await configure(page); await page.locator('#practice-http-client').selectOption('curl');
  expect(await run(page)).toContain("'\\''$(literal)'\\''");
  await configure(page); await page.locator('#practice-http-client').selectOption('powershell');
  expect(await run(page)).toContain("''$(literal)''");
  expect(requests).toBe(0);
  await configure(page); await page.locator('#practice-http-json').fill('{"url":"https://u:p@example.com"}');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('without embedded credentials');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('strict browser codecs round-trip Unicode text and literal plus while malformed bytes fail explicitly', async ({ page }) => {
  await page.goto('./'); await open(page, 'Strict text transport codecs');
  const text = '\u00e9 \u{1f4bb} +';
  for (const kind of ['base64', 'base64url', 'url']) {
    await page.locator('#practice-codec-kind').selectOption(kind);
    await page.locator('#practice-codec-direction').selectOption('encode');
    await page.locator('#practice-codec-text').fill(text);
    const encoded = await run(page); await configure(page);
    await page.locator('#practice-codec-direction').selectOption('decode');
    await page.locator('#practice-codec-text').fill(encoded);
    expect(await run(page)).toBe(text); await configure(page);
  }
  await page.locator('#practice-codec-text').fill('a+b'); expect(await run(page)).toBe('a+b');
  await configure(page); await page.locator('#practice-codec-text').fill('%C0%AF');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toHaveClass(/failed/);
});

test('timestamp conversion exposes exact epoch units, real browser DST formatting and invalid calendar errors', async ({ page }) => {
  await page.goto('./'); await open(page, 'Timestamp and timezone workbench');
  await page.locator('#practice-time-zone').fill('America/New_York');
  await page.locator('#practice-time-text').fill('2024-03-10T07:00:00Z');
  const time = JSON.parse(await run(page)); expect(time.local).toContain('03:00:00 GMT-04:00');
  await configure(page); await page.locator('#practice-time-format').selectOption('seconds');
  await page.locator('#practice-time-text').fill('-0.001');
  const previous = JSON.parse(await run(page)); expect(previous.epochMilliseconds).toBe(-1); expect(previous.epochSeconds).toBe('-0.001');
  await configure(page); await page.locator('#practice-time-format').selectOption('iso');
  await page.locator('#practice-time-text').fill('2023-02-29T00:00:00Z');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('Impossible calendar');
});

test('actual cron worker calculates future UTC instants and reports exhausted horizons without scheduling', async ({ page }) => {
  await page.goto('./'); await open(page, 'UTC cron preview');
  const preview = JSON.parse(await run(page));
  expect(preview.next[0]).toBe('2024-02-29T00:15:00.000Z'); expect(preview.next).toHaveLength(5);
  await expect(page.locator('#practice-status')).toContainText('nothing scheduled');
  await expect.poll(() => page.workers().filter(worker => worker.url().includes('cron-worker')).length).toBe(0);
  await configure(page); await page.locator('#practice-cron-expression').fill('0 0 31 2 *');
  const exhausted = JSON.parse(await run(page)); expect(exhausted.next).toEqual([]); expect(exhausted.exhausted).toBe(true);
  await expect(page.locator('#practice-status')).toContainText('Search horizon exhausted');
  await configure(page); await page.locator('#practice-cron-expression').fill('60 * * * *');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('Cron preview failed');
});

test('cancel, close and timeout terminate a deliberately nonresponding native cron worker and normal work recovers', async ({ page }) => {
  await page.route('**/cron-worker-*.js', route => route.fulfill({ contentType: 'application/javascript', body: 'self.addEventListener("message", () => {});' }));
  await page.goto('./');
  for (const action of ['cancel', 'close', 'timeout']) {
    await open(page, 'UTC cron preview'); await page.locator('#practice-run').click();
    await expect(page.locator('#practice-cancel')).toBeVisible();
    if (action === 'timeout') await expect(page.locator('#practice-status')).toContainText('timed out after four seconds');
    else await page.locator(`#practice-${action}`).click();
    await expect.poll(() => page.workers().filter(worker => worker.url().includes('cron-worker')).length).toBe(0);
    if (action !== 'close') await page.locator('#practice-close').click();
  }
  await page.unroute('**/cron-worker-*.js');
  await open(page, 'UTC cron preview');
  expect(JSON.parse(await run(page)).next).toHaveLength(5);
});

test('JWT inspection labels even unsigned synthetic claims unverified and rejects invalid time claims', async ({ page }) => {
  await page.goto('./'); await open(page, 'Untrusted JWT claim inspector');
  const jwt = JSON.parse(await run(page));
  expect(jwt.claims.exp.observation).toBe('expired'); expect(jwt.signature).toContain('UNVERIFIED');
  await expect(page.locator('#practice-status')).toContainText('UNVERIFIED SIGNATURE');
  await configure(page);
  const token = `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from('{"exp":"not a number"}').toString('base64url')}.YWJj`;
  await page.locator('#practice-jwt-token').fill(token); await page.locator('#practice-run').click();
  await expect(page.locator('#practice-status')).toContainText('NumericDate');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(token);
});

test('CSS contrast computes explicit alpha compositing and never changes the IDE palette', async ({ page }) => {
  await page.goto('./'); const palette = await page.locator('html').getAttribute('data-palette');
  await open(page, 'CSS color and contrast lab');
  expect(JSON.parse(await run(page)).ratio).toBe(21);
  await configure(page); await page.locator('#practice-color-foreground').fill('rgba(0,0,0,0.5)');
  expect(JSON.parse(await run(page)).effectiveForeground.hex).toBe('#808080');
  expect(await page.locator('html').getAttribute('data-palette')).toBe(palette);
});

test('JSONL explorer filters pasted records, retains original lines and reports malformed input explicitly', async ({ page }) => {
  await page.goto('./'); await open(page, 'JSON-lines log explorer');
  await page.locator('#practice-jsonl-text').fill('{"timestamp":"bad","level":"error","message":"synthetic"}\n\n{"timestamp":"2024-01-01T00:00:00Z","level":"info"}');
  await page.locator('#practice-jsonl-order').selectOption('oldest');
  const records = JSON.parse(await run(page)); expect(records.records.map((record: { line: number }) => record.line)).toEqual([3, 1]);
  expect(records.invalidOrMissingTimestamps[0].line).toBe(1);
  await configure(page); await page.locator('#practice-jsonl-level').fill('error');
  expect(JSON.parse(await run(page)).matched).toBe(1);
  await configure(page); await page.locator('#practice-jsonl-text').fill('{}\nmalformed');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('Line 2');
});

test('SemVer checks real caret compatibility and explicit prerelease policy instead of package lookup', async ({ page }) => {
  await page.goto('./'); await open(page, 'Semantic version compatibility');
  await page.locator('#practice-semver-candidate').fill('1.2.4-beta');
  expect(JSON.parse(await run(page)).satisfies).toBe(false);
  await configure(page); await page.locator('#practice-semver-prerelease').selectOption('include');
  expect(JSON.parse(await run(page)).satisfies).toBe(true);
  await configure(page); await page.locator('#practice-semver-candidate').fill('01.2.3');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('strict SemVer');
});

test('CIDR calculates actual IPv4/IPv6 ranges, exact huge counts and same-family membership offline', async ({ page }) => {
  await page.goto('./'); await open(page, 'IPv4 and IPv6 CIDR workbench');
  const ipv4 = JSON.parse(await run(page)); expect(ipv4.network).toBe('192.168.1.0/24'); expect(ipv4.membership.contains).toBe(true);
  await configure(page); await page.locator('#practice-cidr-network').fill('2001:db8::42/64'); await page.locator('#practice-cidr-probe').fill('2001:db8::ffff');
  const ipv6 = JSON.parse(await run(page)); expect(ipv6.addressCount).toBe('18446744073709551616'); expect(ipv6.broadcast).toBeNull();
  await configure(page); await page.locator('#practice-cidr-probe').fill('127.0.0.1');
  await page.locator('#practice-run').click(); await expect(page.locator('#practice-status')).toContainText('same address family');
});

test('all ten non-DSA tools work with editor-only Java and preserve the saved program/input without a runtime', async ({ page }) => {
  await page.goto('./'); await page.locator('#language').selectOption('java');
  await page.locator('#stdin').fill('synthetic preserved input');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('cotg.workspace.v1')!).documents.java.stdin)).toBe('synthetic preserved input');
  const before = await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'));
  await open(page, 'Markdown code packaging');
  for (const id of ['markdown', 'http', 'codecs', 'time', 'cron', 'jwt', 'colors', 'jsonl', 'semver', 'cidr']) {
    await page.locator('#practice-tool').selectOption(id);
    await run(page); await expect(page.locator('iframe')).toHaveCount(0);
  }
  await page.locator('#practice-close').click();
  expect(await page.evaluate(() => localStorage.getItem('cotg.workspace.v1'))).toBe(before);
  await expect(page.locator('#run')).toBeDisabled();
});

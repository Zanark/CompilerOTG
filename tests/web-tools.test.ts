import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownCode, httpRecipe, textCodec, inspectJwt, colorContrast } from '../src/web-tools.ts';

test('Markdown fences cannot close on contained markers and retain exact code with explicit wrapper boundaries', () => {
  const source = 'const text = "```` and ~~~~~";';
  assert.equal(markdownCode(source, 'javascript', '`'), `\`\`\`\`\`javascript\n${source}\n\`\`\`\`\``);
  assert.equal(markdownCode(source + '\n', 'javascript', '~'), `~~~~~~javascript\n${source}\n~~~~~~`);
  assert.throws(() => markdownCode('', 'python', '`'), /nonempty/);
  assert.throws(() => markdownCode('a'.repeat(128001), 'c', '`'), /128000/);
});

test('HTTP recipes quote distinct target languages without issuing a request or losing repeated query data', async () => {
  const request = JSON.stringify({ url: 'https://example.com/api?tag=a&tag=b', method: 'POST', headers: { "X-Test": "it's $(literal)" }, body: "Unicode \u00e9\n'$(unsafe)' `literal`" });
  const fetch = httpRecipe(request, 'fetch');
  assert.ok(fetch.includes('https://example.com/api?tag=a&tag=b'));
  assert.ok(fetch.includes('"body": "Unicode \u00e9\\n\'$(unsafe)\' `literal`"'));
  let captured: unknown;
  const execute = new Function('fetch', 'console', `return (async () => { ${fetch} })();`);
  await execute(async (url: string, options: unknown) => { captured = { url, options }; return { status: 200, text: async () => 'synthetic' }; }, { log() {} });
  assert.deepEqual(captured, { url: 'https://example.com/api?tag=a&tag=b', options: { method: 'POST', headers: { 'X-Test': "it's $(literal)" }, body: "Unicode \u00e9\n'$(unsafe)' `literal`" } });
  assert.ok(httpRecipe(request, 'curl').includes("'\\''$(unsafe)'\\''"));
  assert.ok(httpRecipe(request, 'powershell').includes("''$(unsafe)''"));
  for (const bad of [{ url: 'file:///local' }, { url: 'https://u:p@example.com' }, { url: 'https://example.com', method: 'GET', body: '' },
    { url: 'https://example.com', headers: { x: 'a\r\nInjected: true' } }, { url: 'https://example.com', headers: { X: '1', x: '2' } }]) {
    assert.throws(() => httpRecipe(JSON.stringify(bad), 'fetch'));
  }
  assert.throws(() => httpRecipe('{"url":"https://example.com","method":"POST","body":"\\u0000"}', 'curl'), /NUL/);
});

test('strict codecs round-trip UTF8 scalars, BOM and literal plus without accepting replacement or noncanonical bytes', () => {
  for (const kind of ['base64', 'base64url', 'url']) for (const text of ['', 'a', 'ab', 'abc', '\ufeff\u00e9\u{1f4bb}', '+ /?&=']) {
    assert.equal(textCodec(textCodec(text, kind, 'encode'), kind, 'decode'), text);
  }
  assert.equal(textCodec('a+b', 'url', 'decode'), 'a+b');
  assert.equal(textCodec('\u00e9', 'base64', 'encode'), 'w6k=');
  for (const [value, kind] of [['Zh==', 'base64'], ['Zg', 'base64'], ['Zg==', 'base64url'], ['_x', 'base64url'], ['/w==', 'base64'], ['wA==', 'base64'], ['%C0%AF', 'url'], ['%ZZ', 'url']]) {
    assert.throws(() => textCodec(value, kind, 'decode'));
  }
  assert.throws(() => textCodec('\ud800', 'base64', 'encode'), /lone UTF-16/);
});

test('JWT time observations never authenticate decoded claims or accept malformed NumericDates', () => {
  const token = (payload: string) => `${textCodec('{"alg":"none"}', 'base64url', 'encode')}.${textCodec(payload, 'base64url', 'encode')}.`;
  const result = inspectJwt(token('{"sub":"synthetic","exp":0,"nbf":100,"iat":101}'), '1970-01-01T00:00:00Z');
  assert.match(result.signature, /UNVERIFIED/);
  assert.equal(result.claims.exp.observation, 'expired');
  assert.equal(result.claims.nbf.observation, 'not yet active');
  assert.equal(result.claims.iat.observation, 'issued in the future');
  for (const payload of ['[]', '{"exp":"0"}', '{"nbf":null}']) assert.throws(() => inspectJwt(token(payload), '1970-01-01T00:00:00Z'));
  assert.throws(() => inspectJwt(token('{}') + 'A', '1970-01-01T00:00:00Z'));
});

test('color conversion and alpha compositing use actual two-color WCAG math without changing theme assumptions', () => {
  assert.equal(colorContrast('#000', '#fff').ratio, 21);
  assert.equal(colorContrast('#fff0', '#000').ratio, 1);
  const red = colorContrast('hsl(0,100%,50%)', 'rgb(255,255,255)');
  assert.equal(red.foreground.hex, '#ff0000');
  assert.ok(Math.abs(red.ratio - 3.9984767707539985) < 1e-10);
  assert.equal(red.AA.normal, false); assert.equal(red.AA.large, true);
  assert.equal(colorContrast('rgba(0,0,0,0.5)', '#fff').effectiveForeground.hex, '#808080');
  for (const [front, back] of [['#12345', '#fff'], ['rgb(256,0,0)', '#fff'], ['rgba(0,0,0,2)', '#fff'], ['#000', '#fff8']]) assert.throws(() => colorContrast(front, back));
});

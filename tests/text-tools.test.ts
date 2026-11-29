import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectUnicode, outputDifference, queryJson, textDigest } from '../src/text-tools.ts';

test('output diff aligns insertions/deletions and exposes exact whitespace code units', () => {
  const left = 'one\ntwo\nthree\n', right = 'one\ninsert\ntwo\nthree\n';
  const difference = outputDifference(left, right, 'exact');
  assert.deepEqual(difference.lines.filter(row => row.kind === 'added').map(row => row.text), ['insert']);
  assert.equal(difference.lines.filter(row => row.kind !== 'added').map(row => row.text).join('\n'), left);
  assert.equal(difference.lines.filter(row => row.kind !== 'removed').map(row => row.text).join('\n'), right);
  assert.deepEqual(outputDifference('42 \r\n', '42', 'exact').firstDifference, { utf16Offset: 2, leftCodeUnit: '0x0020', rightCodeUnit: '<end>' });
  assert.equal(outputDifference('42 \r\n', '42', 'final-whitespace').equal, true);
  assert.equal(outputDifference(' 42', '42', 'final-whitespace').equal, false);
  assert.equal(outputDifference('', '', 'exact').firstDifference, null);
  assert.deepEqual(outputDifference('"x\\r\\n"', '"x\\n"', 'exact', 'json-string').firstDifference, { utf16Offset: 1, leftCodeUnit: '0x000d', rightCodeUnit: '0x000a' });
  assert.throws(() => outputDifference('[]', '""', 'exact', 'json-string'), /quoted JSON string/);
  assert.throws(() => outputDifference('\n'.repeat(200), '', 'exact'), /200 lines/);
  assert.throws(() => outputDifference('a'.repeat(16001), '', 'exact'), /16,000/);
});

test('Unicode distinguishes graphemes, code points, UTF16 and real UTF8 while flagging lone surrogates', () => {
  const text = 'e\u0301\u{1f469}\u200d\u{1f4bb}';
  const result = JSON.parse(inspectUnicode(text, 'inspect'));
  assert.equal(result.graphemeCount, 2);
  assert.equal(result.codePointCount, 5);
  assert.equal(result.utf16Units, 7);
  assert.equal(result.utf8ByteCount, 14);
  assert.equal(result.codePoints[3].utf16Offset, 4);
  assert.equal(inspectUnicode('e\u0301', 'NFC'), '\u00e9');
  assert.equal(inspectUnicode('\ufb01', 'NFKC'), 'fi');
  const lone = JSON.parse(inspectUnicode('\ud800', 'inspect'));
  assert.equal(lone.loneSurrogates, 1);
  assert.equal(lone.utf8Hex, 'ef bf bd');
  assert.throws(() => inspectUnicode('x'.repeat(2049), 'inspect'), /2,048/);
});

test('JSON Pointer supports escaped/empty/own keys and rejects inherited properties and ambiguous array indices', () => {
  const text = '{"a/b":{"~m":[null,{"__proto__":"own"}]},"":0,"~1":42,"items":[1]}';
  assert.equal(queryJson(text, '/a~1b/~0m/1/__proto__', 'value'), '"own"');
  assert.equal(queryJson(text, '/', 'value'), '0');
  assert.equal(queryJson(text, '/~01', 'value'), '42');
  assert.deepEqual(JSON.parse(queryJson(text, '', 'children')).slice(0, 2), [
    { pointer: '/a~1b', type: 'object' }, { pointer: '/', type: 'number' },
  ]);
  assert.deepEqual(JSON.parse(queryJson('[null]', '/0', 'children')), []);
  for (const pointer of ['/toString', '/items/01', '/items/-', '/items/length', '/missing']) {
    assert.throws(() => queryJson(text, pointer, 'value'), /existing own/);
  }
  for (const pointer of ['#/items', '/~2']) assert.throws(() => queryJson(text, pointer, 'value'), /RFC 6901/);
  assert.throws(() => queryJson(JSON.stringify(Array(201).fill(0)), '', 'children'), /200 children/);
});

test('text digests use actual WebCrypto known vectors with exact whitespace and validation', async () => {
  const sha256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
  const sha384 = 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7';
  const sha512 = 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f';
  for (const [algorithm, expected] of [['SHA-256', sha256], ['SHA-384', sha384], ['SHA-512', sha512]]) {
    const answer = await textDigest('abc', algorithm, expected.toUpperCase());
    assert.equal(answer.hex, expected); assert.equal(answer.matches, true);
  }
  assert.equal((await textDigest('abc\n', 'SHA-256', sha256)).matches, false);
  assert.equal((await textDigest('\u00e9', 'SHA-256', '')).utf8Bytes, 2);
  await assert.rejects(() => textDigest('\ud800', 'SHA-256', ''), /lone UTF-16/);
  await assert.rejects(() => textDigest('abc', 'SHA-256', 'not-hex'), /64 hexadecimal/);
  await assert.rejects(() => textDigest('x'.repeat(64001), 'SHA-256', ''), /64,000/);
});

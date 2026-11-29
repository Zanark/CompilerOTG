import { parseSample } from './practice-models.ts';
import { normalizePracticeOutput, type ComparisonMode } from './practice-execution.ts';

export function outputDifference(left: string, right: string, comparison: ComparisonMode, inputForm = 'text') {
  if ([left, right].some(text => text.length > 16000)) throw new Error('Each output input is limited to 16,000 UTF-16 units.');
  if (!['text', 'json-string'].includes(inputForm)) throw new Error('Choose text or a JSON-quoted string.');
  const decode = (text: string) => {
    if (inputForm === 'text') return text;
    const value = parseSample(text);
    if (typeof value !== 'string') throw new Error('JSON-string mode requires a quoted JSON string on each side.');
    return value;
  };
  left = decode(left); right = decode(right);
  if ([left, right].some(text => text.split('\n').length > 200)) {
    throw new Error('Each output is limited to 16,000 UTF-16 units and 200 lines.');
  }
  const a = normalizePracticeOutput(left, comparison), b = normalizePracticeOutput(right, comparison);
  const linesA = a.split('\n'), linesB = b.split('\n'), columns = linesB.length + 1;
  const lengths = new Uint16Array((linesA.length + 1) * columns);
  for (let i = linesA.length - 1; i >= 0; i--) for (let j = linesB.length - 1; j >= 0; j--) {
    lengths[i * columns + j] = linesA[i] === linesB[j] ? 1 + lengths[(i + 1) * columns + j + 1]
      : Math.max(lengths[(i + 1) * columns + j], lengths[i * columns + j + 1]);
  }
  const lines: { kind: 'same' | 'removed' | 'added'; leftLine?: number; rightLine?: number; text: string }[] = [];
  let i = 0, j = 0, offset = 0;
  while (i < linesA.length || j < linesB.length) {
    if (i < linesA.length && j < linesB.length && linesA[i] === linesB[j]) {
      lines.push({ kind: 'same', leftLine: ++i, rightLine: ++j, text: linesA[i - 1] });
    } else if (i < linesA.length && (j >= linesB.length || lengths[(i + 1) * columns + j] >= lengths[i * columns + j + 1])) {
      lines.push({ kind: 'removed', leftLine: ++i, text: linesA[i - 1] });
    } else lines.push({ kind: 'added', rightLine: ++j, text: linesB[j - 1] });
  }
  while (offset < Math.min(a.length, b.length) && a[offset] === b[offset]) offset++;
  const unit = (text: string) => offset < text.length ? `0x${text.charCodeAt(offset).toString(16).padStart(4, '0')}` : '<end>';
  return {
    equal: a === b, comparison, inputForm, leftUtf16Units: a.length, rightUtf16Units: b.length,
    firstDifference: a === b ? null : { utf16Offset: offset, leftCodeUnit: unit(a), rightCodeUnit: unit(b) },
    notation: 'Lines are 1-based; the first mismatch offset is 0-based after selected normalization. JSON escapes expose tabs/CR; quoted trailing spaces remain data.',
    lines,
  };
}

const normalizationForms = ['NFC', 'NFD', 'NFKC', 'NFKD'] as const;
export function inspectUnicode(text: string, form: string): string {
  if (text.length > 2048) throw new Error('Unicode input is limited to 2,048 UTF-16 units.');
  if (form !== 'inspect') {
    const normalization = normalizationForms.find(value => value === form);
    if (!normalization) throw new Error('Choose inspection or a supported Unicode normalization.');
    return text.normalize(normalization);
  }
  if (typeof Intl.Segmenter !== 'function') throw new Error('This browser does not support grapheme segmentation.');
  let offset = 0, loneSurrogates = 0;
  const codePoints = Array.from(text, character => {
    const point = character.codePointAt(0)!, utf16Offset = offset;
    offset += character.length;
    const loneSurrogate = point >= 0xd800 && point <= 0xdfff;
    if (loneSurrogate) loneSurrogates++;
    return { character, codePoint: `U+${point.toString(16).toUpperCase().padStart(4, '0')}`, utf16Offset, loneSurrogate };
  });
  const graphemes = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)]
    .map(item => ({ text: item.segment, utf16Offset: item.index }));
  const bytes = new TextEncoder().encode(text);
  return JSON.stringify({
    utf16Units: text.length, codePointCount: codePoints.length, graphemeCount: graphemes.length,
    utf8ByteCount: bytes.length, utf8Hex: Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(' '),
    loneSurrogates, utf8Note: loneSurrogates ? 'TextEncoder replaces lone UTF-16 surrogates with U+FFFD.' : 'UTF-8 encodes the supplied Unicode scalars.',
    codePoints, graphemes, normalization: Object.fromEntries(normalizationForms.map(value => [value, text.normalize(value)])),
  }, null, 2);
}

export function queryJson(text: string, pointer: string, output: string): string {
  let node = parseSample(text);
  if (pointer.length > 1024 || (pointer !== '' && !pointer.startsWith('/')) || /~(?![01])/.test(pointer)) {
    throw new Error('Use an RFC 6901 string pointer: empty for root, otherwise / segments with ~0 and ~1 escapes; at most 1,024 characters.');
  }
  if (!['value', 'children'].includes(output)) throw new Error('Choose JSON value or child pointers.');
  const tokens = pointer === '' ? [] : pointer.slice(1).split('/').map(token => token.replaceAll('~1', '/').replaceAll('~0', '~'));
  for (const [index, token] of tokens.entries()) {
    if (node === null || typeof node !== 'object' || !Object.hasOwn(node, token)
      || (Array.isArray(node) && (!/^(0|[1-9][0-9]*)$/.test(token) || Number(token) >= node.length))) {
      throw new Error(`Pointer segment ${index + 1} does not select an existing own value.`);
    }
    node = Array.isArray(node) ? node[Number(token)] : node[token];
  }
  if (output === 'value') return JSON.stringify(node, null, 2);
  const children = node !== null && typeof node === 'object' ? Object.entries(node) : [];
  if (children.length > 200) throw new Error('Child discovery accepts at most 200 children; query a narrower pointer.');
  return JSON.stringify(children.map(([key, value]) => ({
    pointer: `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`,
    type: value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value,
  })), null, 2);
}

export async function textDigest(text: string, algorithm: string, expected: string) {
  if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) throw new Error('Choose SHA-256, SHA-384 or SHA-512.');
  if (text.length > 64000) throw new Error('Digest text is limited to 64,000 UTF-16 units.');
  if (Array.from(text).some(character => {
    const point = character.codePointAt(0)!;
    return point >= 0xd800 && point <= 0xdfff;
  })) throw new Error('Digest input contains a lone UTF-16 surrogate; choose its intended Unicode replacement explicitly.');
  const length = Number(algorithm.slice(4)) / 4, wanted = expected.trim();
  if (wanted && (wanted.length !== length || !/^[0-9a-fA-F]+$/.test(wanted))) {
    throw new Error(`Expected ${algorithm} digest needs exactly ${length} hexadecimal characters.`);
  }
  if (!crypto.subtle) throw new Error('WebCrypto is unavailable; use HTTPS or localhost in a supported browser.');
  const bytes = new TextEncoder().encode(text), buffer = await crypto.subtle.digest(algorithm, bytes);
  const hex = Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
  return { hex, utf8Bytes: bytes.length, matches: wanted ? hex === wanted.toLowerCase() : undefined };
}

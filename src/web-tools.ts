import { parseSample } from './practice-models.ts';
import { strictUtf8 } from './utf8.ts';
import { parseInstant } from './time-tools.ts';
import type { LanguageId } from './languages.ts';
import { MAX_SOURCE } from './workspace.ts';

export function markdownCode(source: string, language: LanguageId, marker: string) {
  if (!source.length || source.length > MAX_SOURCE) throw new Error(`Select nonempty code up to ${MAX_SOURCE} characters.`);
  if (marker !== '`' && marker !== '~') throw new Error('Choose a backtick or tilde fence.');
  let longest = 2;
  for (const match of source.matchAll(marker === '`' ? /`+/g : /~+/g)) longest = Math.max(longest, match[0].length);
  const fence = marker.repeat(longest + 1);
  return `${fence}${language}\n${source}${source.endsWith('\n') ? '' : '\n'}${fence}`;
}

export function httpRecipe(text: string, target: string) {
  const request = parseSample(text);
  if (!request || typeof request !== 'object' || Array.isArray(request)) throw new Error('Use a JSON request object.');
  if (Object.keys(request).some(key => !['url', 'method', 'headers', 'body'].includes(key))) throw new Error('Supported request fields: url, method, headers and body only.');
  const { url, method = 'GET', headers = {}, body } = request;
  if (typeof url !== 'string' || /[\s\u0000-\u001f\u007f]/u.test(url)) throw new Error('URL must be HTTP(S), without whitespace or controls.');
  const address = new URL(url);
  if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password || /^https?:\/\/[^/?#]*@/i.test(url)) throw new Error('Use HTTP(S) without embedded credentials.');
  if (typeof method !== 'string' || !['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(method)) throw new Error('Use an uppercase supported HTTP method.');
  if (!headers || typeof headers !== 'object' || Array.isArray(headers) || Object.keys(headers).length > 32) throw new Error('Headers need an object with at most 32 entries.');
  const seen = new Set<string>();
  const entries = Object.entries(headers).map(([name, value]) => {
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || typeof value !== 'string' || /[^\u0020-\u007e]/.test(value)
      || seen.has(name.toLowerCase())) throw new Error('Header names must be unique tokens; values must be printable ASCII without controls.');
    seen.add(name.toLowerCase());
    return [name, value] as const;
  });
  if (body !== undefined && (typeof body !== 'string' || method === 'GET' || method === 'HEAD')) throw new Error('Body must be text and is not allowed for GET/HEAD.');
  if (target === 'fetch') return `const response = await fetch(${JSON.stringify(address.href)}, ${JSON.stringify({ method, headers, ...(body !== undefined ? { body } : {}) }, null, 2)});\nconsole.log(response.status, await response.text());`;
  if (typeof body === 'string' && body.includes('\0')) throw new Error('Shell recipes cannot represent NUL arguments; use the fetch recipe.');
  const quote = (value: string) => `'${value.replaceAll("'", target === 'curl' ? "'\\''" : "''")}'`;
  if (target === 'curl') return ['curl', '--request', quote(method), ...entries.flatMap(([key, value]) => ['--header', quote(`${key}: ${value}`)]),
    ...(body !== undefined ? ['--data-raw', quote(body)] : []), '--url', quote(address.href)].join(' ');
  if (target === 'powershell') return `$headers = @{\n${entries.map(([key, value]) => `  ${quote(key)} = ${quote(value)}`).join('\n')}\nInvoke-WebRequest -Method ${quote(method)} -Uri ${quote(address.href)} -Headers $headers${body !== undefined ? ` -Body ${quote(body)}` : ''}`;
  throw new Error('Choose fetch, cURL (POSIX shell), or PowerShell.');
}

export function textCodec(text: string, kind: string, direction: string) {
  if (text.length > 64000) throw new Error('Codec input is limited to 64,000 UTF-16 units.');
  if (!['base64', 'base64url', 'url'].includes(kind) || !['encode', 'decode'].includes(direction)) throw new Error('Choose a supported codec/direction.');
  if (kind === 'url') {
    if (direction === 'encode') { strictUtf8(text); return encodeURIComponent(text); }
    const decoded = decodeURIComponent(text);
    strictUtf8(decoded);
    return decoded;
  }
  if (direction === 'encode') {
    const bytes = strictUtf8(text);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const encoded = btoa(binary);
    return kind === 'base64url' ? encoded.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : encoded;
  }
  if (kind === 'base64' ? !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(text)
    : !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) throw new Error('Use canonical padded Base64 or unpadded Base64url, without whitespace.');
  const normalized = kind === 'base64url' ? text.replaceAll('-', '+').replaceAll('_', '/') : text;
  const binary = atob(normalized);
  const decoded = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
  if (textCodec(decoded, kind, 'encode') !== text) throw new Error('Noncanonical encoding or unused padding bits.');
  return decoded;
}

export function inspectJwt(token: string, reference: string) {
  if (token.length > 16000) throw new Error('Token limit: 16,000 characters; use synthetic development examples only.');
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !/^[A-Za-z0-9_-]*$/.test(parts[2]) || parts[2].length % 4 === 1) throw new Error('Use three compact JWT segments, with Base64url header/payload and an optional signature.');
  if (parts[2]) {
    const binary = atob(parts[2].replaceAll('-', '+').replaceAll('_', '/'));
    if (btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') !== parts[2]) throw new Error('Signature encoding is noncanonical; signature is never verified.');
  }
  const object = (part: string) => {
    const value = parseSample(textCodec(part, 'base64url', 'decode'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('JWT header/payload must be JSON objects.');
    return value;
  };
  const header = object(parts[0]), payload = object(parts[1]);
  const now = parseInstant(reference, 'iso') / 1000;
  const claims = Object.fromEntries(['exp', 'nbf', 'iat'].filter(key => Object.hasOwn(payload, key)).map(key => {
    const value = payload[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value * 1000) > 8640000000000000) throw new Error(`${key} must be a representable NumericDate number.`);
    return [key, { seconds: value, utc: new Date(value * 1000).toISOString(),
      observation: key === 'exp' ? now >= value ? 'expired' : 'not expired' : key === 'nbf' ? now < value ? 'not yet active' : 'time reached' : now < value ? 'issued in the future' : 'issued at/before reference' }];
  }));
  return { signature: 'UNVERIFIED - decoding does not authenticate any claim or issuer.', reference: new Date(now * 1000).toISOString(), header, payload, claims };
}

function color(text: string): [number, number, number, number] {
  if (text.length > 100) throw new Error('Color input limit: 100 characters.');
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text.trim());
  if (hex) {
    const full = hex[1].length < 5 ? Array.from(hex[1], char => char + char).join('') : hex[1];
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16), full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1];
  }
  const match = /^(rgb|rgba|hsl|hsla)\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(%?)\s*,\s*(-?\d+(?:\.\d+)?)(%?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/i.exec(text.trim());
  if (!match) throw new Error('Use #RGB[A], #RRGGBB[AA], rgb[a](r,g,b[,a]) or hsl[a](h,s%,l%[,a]).');
  const kind = match[1].toLowerCase(), x = Number(match[2]), y = Number(match[3]), z = Number(match[5]), a = match[7] === undefined ? 1 : Number(match[7]);
  if ((kind.endsWith('a') && match[7] === undefined) || (!kind.endsWith('a') && match[7] !== undefined) || a < 0 || a > 1) throw new Error('Alpha must be 0..1 and match rgb/rgba or hsl/hsla syntax.');
  if (kind.startsWith('rgb')) {
    if (match[4] || match[6] || [x, y, z].some(value => value < 0 || value > 255)) throw new Error('RGB channels must be 0..255 numbers, not percentages.');
    return [x, y, z, a];
  }
  if (match[4] !== '%' || match[6] !== '%' || y < 0 || y > 100 || z < 0 || z > 100) throw new Error('HSL saturation/lightness must be 0..100%.');
  const h = ((x % 360) + 360) % 360 / 60, s = y / 100, l = z / 100, c = (1 - Math.abs(2 * l - 1)) * s, v = c * (1 - Math.abs(h % 2 - 1)), m = l - c / 2;
  const triplets = [[c, v, 0], [v, c, 0], [0, c, v], [0, v, c], [v, 0, c], [c, 0, v]];
  const channels = triplets[Math.floor(h)].map(value => (value + m) * 255);
  return [channels[0], channels[1], channels[2], a];
}
function colorFormats(channels: [number, number, number, number]) {
  const [r, g, b, a] = channels, values = [r, g, b].map(value => value / 255);
  const max = Math.max(...values), min = Math.min(...values), delta = max - min, l = (max + min) / 2;
  const h = delta === 0 ? 0 : 60 * (max === values[0] ? (values[1] - values[2]) / delta % 6 : max === values[1] ? (values[2] - values[0]) / delta + 2 : (values[0] - values[1]) / delta + 4);
  return { hex: `#${[r, g, b, ...(a === 1 ? [] : [a * 255])].map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`,
    rgb: `rgba(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}, ${a.toFixed(5)})`,
    hsl: `hsla(${((h + 360) % 360).toFixed(3)}, ${(delta ? delta / (1 - Math.abs(2 * l - 1)) * 100 : 0).toFixed(3)}%, ${(l * 100).toFixed(3)}%, ${a.toFixed(5)})` };
}
export function colorContrast(foreground: string, background: string) {
  const front = color(foreground), back = color(background);
  if (back[3] !== 1) throw new Error('Background must be opaque; no unknown wallpaper is assumed.');
  const effective: [number, number, number, number] = [front[0] * front[3] + back[0] * (1 - front[3]), front[1] * front[3] + back[1] * (1 - front[3]), front[2] * front[3] + back[2] * (1 - front[3]), 1];
  const luminance = (channels: number[]) => channels.slice(0, 3).map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
  const a = luminance(effective), b = luminance(back), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  return { foreground: colorFormats(front), background: colorFormats(back), effectiveForeground: colorFormats(effective), ratio,
    AA: { normal: ratio >= 4.5, large: ratio >= 3 }, AAA: { normal: ratio >= 7, large: ratio >= 4.5 },
    scope: 'Explicit two-color WCAG contrast only; large text means at least 18pt or bold 14pt. Does not assess wallpaper, fonts, focus or the IDE theme.' };
}

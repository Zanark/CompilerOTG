import { parseSample } from './practice-models.ts';
import { parseInstant } from './time-tools.ts';

export function exploreJsonl(text: string, query: string, level: string, order: string) {
  if (text.length > 32000 || text.split(/\r\n?|\n/).length > 200 || query.length > 200 || level.length > 60) throw new Error('JSONL bounds: 32,000 characters, 200 lines, query 200 and level 60 characters.');
  if (!['input', 'oldest', 'newest'].includes(order)) throw new Error('Choose input, oldest or newest order.');
  const records = text.split(/\r\n?|\n/).flatMap((line, index) => {
    if (!line.trim()) return [];
    try {
      const data = parseSample(line);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Each nonblank line must be a JSON object.');
      let timestamp: number | null = null, timestampError: string | null = null;
      if (Object.hasOwn(data, 'timestamp')) {
        try {
          if (typeof data.timestamp !== 'string') throw new Error('timestamp must be an explicit-offset ISO string.');
          timestamp = parseInstant(data.timestamp, 'iso');
        } catch (error) { timestampError = error instanceof Error ? error.message : String(error); }
      } else timestampError = 'Missing timestamp.';
      return [{ line: index + 1, data, timestamp, timestampError }];
    } catch (error) { throw new Error(`Line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`); }
  });
  if (!records.length) throw new Error('Paste at least one nonblank JSON object line.');
  const selected = records.filter(record => (!level || (Object.hasOwn(record.data, 'level') && record.data.level === level))
    && (!query || JSON.stringify(record.data).includes(query)));
  if (order !== 'input') selected.sort((a, b) => a.timestamp === null ? b.timestamp === null ? a.line - b.line : 1 : b.timestamp === null ? -1
    : (order === 'oldest' ? a.timestamp - b.timestamp : b.timestamp - a.timestamp) || a.line - b.line);
  return { total: records.length, matched: selected.length, order, invalidOrMissingTimestamps: records.filter(record => record.timestampError).map(record => ({ line: record.line, error: record.timestampError })),
    records: selected, scope: 'Literal case-sensitive text and exact string level. Invalid/missing timestamps sort last, stably; malformed object lines fail the whole request.' };
}

interface Version { core: [bigint, bigint, bigint]; pre: string[]; text: string }
function version(text: string): Version {
  if (text.length > 200) throw new Error('Version limit: 200 characters.');
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(text);
  if (!match || (match[4]?.split('.').some(value => /^\d+$/.test(value) && value.length > 1 && value.startsWith('0')))) throw new Error('Use strict SemVer major.minor.patch with valid prerelease/build identifiers and no numeric leading zeros.');
  return { core: [BigInt(match[1]), BigInt(match[2]), BigInt(match[3])], pre: match[4]?.split('.') ?? [], text };
}
function precedence(a: Version, b: Version): number {
  for (let index = 0; index < 3; index++) if (a.core[index] !== b.core[index]) return a.core[index] < b.core[index] ? -1 : 1;
  if (!a.pre.length || !b.pre.length) return a.pre.length === b.pre.length ? 0 : a.pre.length ? -1 : 1;
  for (let index = 0; index < Math.max(a.pre.length, b.pre.length); index++) {
    const x = a.pre[index], y = b.pre[index];
    if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
    if (x === y) continue;
    const numericX = /^\d+$/.test(x), numericY = /^\d+$/.test(y);
    if (numericX && numericY) return BigInt(x) < BigInt(y) ? -1 : 1;
    if (numericX !== numericY) return numericX ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}
export function semverCheck(candidate: string, other: string, range: string, prerelease: string) {
  const value = version(candidate), compared = version(other);
  if (!['explicit', 'include'].includes(prerelease)) throw new Error('Choose explicit-tuple or included prerelease policy.');
  if (!range.trim() || range.length > 1000 || range.split('||').length > 8) throw new Error('Use a range up to 1,000 characters and eight OR branches.');
  const branches = range.split('||').map(branch => {
    const tokens = branch.trim().split(/\s+/);
    if (!branch.trim() || tokens.length > 16) throw new Error('Each OR branch needs 1..16 space-separated full-version comparators.');
    let allowsPrerelease = false;
    const checks = tokens.map(token => {
      const match = /^(>=|<=|>|<|=|\^|~)?(.+)$/.exec(token)!;
      const op = match[1] ?? '=', wanted = version(match[2]), cmp = precedence(value, wanted);
      if (wanted.pre.length && wanted.core.every((part, index) => part === value.core[index])) allowsPrerelease = true;
      let satisfied: boolean;
      if (op === '^' || op === '~') {
        const [major, minor, patch] = wanted.core;
        const upper: [bigint, bigint, bigint] = op === '~' ? [major, minor + 1n, 0n] : major > 0n ? [major + 1n, 0n, 0n] : minor > 0n ? [0n, minor + 1n, 0n] : [0n, 0n, patch + 1n];
        satisfied = cmp >= 0 && precedence(value, { core: upper, pre: ['0'], text: `${upper.join('.')}-0` }) < 0;
      } else satisfied = op === '>=' ? cmp >= 0 : op === '<=' ? cmp <= 0 : op === '>' ? cmp > 0 : op === '<' ? cmp < 0 : cmp === 0;
      return { comparator: token, satisfied };
    });
    const prereleaseAllowed = !value.pre.length || prerelease === 'include' || allowsPrerelease;
    return { branch: branch.trim(), satisfied: prereleaseAllowed && checks.every(check => check.satisfied), prereleaseAllowed, checks };
  });
  return { candidate, other, precedence: precedence(value, compared), buildMetadataIgnored: true, range,
    prereleasePolicy: prerelease, satisfies: branches.some(branch => branch.satisfied), branches,
    scope: 'Strict full versions; comparators, whitespace AND, || OR, caret and tilde only. No wildcards, partial versions, hyphen ranges, npm resolution or package lookup. Explicit policy permits prereleases only when the branch names a prerelease of the same core tuple.' };
}

function ip(text: string) {
  if (text.length > 50 || text.includes('%')) throw new Error('Use an unzoned IPv4 or IPv6 address.');
  if (!text.includes(':')) {
    const parts = text.split('.');
    if (parts.length !== 4 || parts.some(part => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)) throw new Error('IPv4 requires four decimal octets 0..255 without leading zeros.');
    return { bits: 32, value: parts.reduce((value, part) => (value << 8n) | BigInt(part), 0n) };
  }
  if (text.includes('.') || !/^[0-9a-f:]+$/i.test(text) || text.split('::').length > 2) throw new Error('Use hexadecimal IPv6 with at most one ::; embedded IPv4 and zones are unsupported.');
  const halves = text.split('::'), left = halves[0] ? halves[0].split(':') : [], right = halves[1] ? halves[1].split(':') : [];
  const count = left.length + right.length;
  if ((halves.length === 1 && count !== 8) || (halves.length === 2 && count >= 8) || [...left, ...right].some(part => !/^[0-9a-f]{1,4}$/i.test(part))) throw new Error('IPv6 needs eight groups, or :: replacing at least one zero group.');
  const parts = halves.length === 1 ? left : [...left, ...Array(8 - count).fill('0'), ...right];
  return { bits: 128, value: parts.reduce((value: bigint, part: string) => (value << 16n) | BigInt(`0x${part}`), 0n) };
}
function address(value: bigint, bits: number) {
  if (bits === 32) return [24n, 16n, 8n, 0n].map(shift => String((value >> shift) & 255n)).join('.');
  const groups = Array.from({ length: 8 }, (_, index) => ((value >> BigInt((7 - index) * 16)) & 65535n).toString(16));
  let start = -1, length = 1;
  for (let index = 0; index < 8;) {
    if (groups[index] !== '0') { index++; continue; }
    let end = index; while (end < 8 && groups[end] === '0') end++;
    if (end - index > length) { start = index; length = end - index; }
    index = end;
  }
  return start < 0 ? groups.join(':') : `${groups.slice(0, start).join(':')}::${groups.slice(start + length).join(':')}`;
}
export function cidrView(text: string, probe: string) {
  if (text.length > 60 || probe.length > 50) throw new Error('CIDR/address inputs exceed their bounds.');
  const parts = text.split('/');
  if (parts.length !== 2 || !/^(0|[1-9]\d{0,2})$/.test(parts[1])) throw new Error('Use an explicit address/prefix with a canonical numeric prefix.');
  const parsed = ip(parts[0]), prefix = Number(parts[1]);
  if (prefix > parsed.bits) throw new Error(`Prefix must be 0..${parsed.bits}.`);
  const count = 1n << BigInt(parsed.bits - prefix), network = parsed.value & ~ (count - 1n), end = network + count - 1n;
  const test = probe ? ip(probe) : null;
  if (test && test.bits !== parsed.bits) throw new Error('Probe and network must use the same address family.');
  const reserved = parsed.bits === 32 && prefix < 31 ? 1n : 0n;
  return { family: `IPv${parsed.bits === 32 ? 4 : 6}`, supplied: address(parsed.value, parsed.bits), network: `${address(network, parsed.bits)}/${prefix}`,
    first: address(network, parsed.bits), last: address(end, parsed.bits), addressCount: count.toString(),
    broadcast: parsed.bits === 32 && prefix < 31 ? address(end, 32) : null,
    usable: parsed.bits === 32 ? { first: address(network + reserved, 32), last: address(end - reserved, 32), count: (count - 2n * reserved).toString(),
      meaning: prefix === 31 ? 'RFC 3021 point-to-point pair: both addresses usable; no directed broadcast.' : prefix === 32 ? 'Single host route; no directed broadcast.' : 'Traditional host range excluding network/broadcast.' } : null,
    membership: test ? { address: address(test.value, test.bits), contains: test.value >= network && test.value <= end } : null,
    scope: 'Exact range arithmetic, not address enumeration, DNS, reachability or public-routability classification. IPv6 has no broadcast.' };
}

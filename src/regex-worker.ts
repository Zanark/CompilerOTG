export interface RegexRequest { pattern: string; flags: string; text: string }
export interface RegexMatch { start: number; end: number; text: string; groups: (string | null)[] }
export type RegexResult = { matches: RegexMatch[]; truncated: boolean } | { error: string };

self.addEventListener('message', (event: MessageEvent<RegexRequest>) => {
  try {
    const { pattern, flags, text } = event.data;
    if (typeof pattern !== 'string' || pattern.length > 256 || typeof text !== 'string' || text.length > 8192
      || typeof flags !== 'string' || !/^[dgimsuvy]*$/.test(flags) || flags.length > 8) throw new Error('Use a pattern up to 256 characters, valid JavaScript flags, and at most 8,192 input characters.');
    const regex = new RegExp(pattern, flags);
    const matches: RegexMatch[] = [];
    let truncated = false, budget = 48000;
    while (true) {
      const match = regex.exec(text);
      if (!match) break;
      if (matches.length === 100) { truncated = true; break; }
      const row = {
        start: match.index, end: match.index + match[0].length, text: match[0].slice(0, 2000),
        groups: match.slice(1, 21).map(value => value === undefined ? null : value.slice(0, 200)),
      };
      if (match[0].length > 2000 || match.length > 21 || match.slice(1).some(value => value !== undefined && value.length > 200)) truncated = true;
      budget -= JSON.stringify(row).length;
      if (budget < 0) { truncated = true; break; }
      matches.push(row);
      if (!regex.global) break;
      if (!match[0].length) {
        if (regex.lastIndex >= text.length) break;
        const code = text.codePointAt(regex.lastIndex)!;
        regex.lastIndex += (regex.unicode || flags.includes('v')) && code > 0xffff ? 2 : 1;
      }
    }
    self.postMessage({ matches, truncated } satisfies RegexResult);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) } satisfies RegexResult);
  }
});

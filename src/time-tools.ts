export function parseInstant(text: string, format: string): number {
  if (text.length > 100) throw new Error('Timestamp limit: 100 characters.');
  if (format === 'seconds' || format === 'milliseconds') {
    const match = /^(-?)(0|[1-9]\d*)(?:\.(\d{1,3}))?$/.exec(text);
    if (!match || (format === 'milliseconds' && match[3] !== undefined)) throw new Error('Use integer milliseconds or decimal seconds with up to three fraction digits.');
    const magnitude = BigInt(match[2]) * (format === 'seconds' ? 1000n : 1n) + BigInt((match[3] ?? '').padEnd(3, '0'));
    const value = Number(match[1] ? -magnitude : magnitude);
    if (!Number.isSafeInteger(value) || Math.abs(value) > 8640000000000000) throw new Error('Timestamp is outside the representable date range.');
    return value;
  }
  if (format !== 'iso') throw new Error('Choose explicit-offset ISO, epoch seconds or epoch milliseconds.');
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(text);
  if (!match) throw new Error('Use YYYY-MM-DDTHH:mm:ss[.SSS]Z or an explicit +/-HH:mm offset; local/naive dates are not accepted.');
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  const milliseconds = Number((match[7] ?? '').padEnd(3, '0')), date = new Date(0);
  date.setUTCFullYear(year, month - 1, day); date.setUTCHours(hour, minute, second, milliseconds);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59
    || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw new Error('Impossible calendar date/time; leap seconds and 24:00 are unsupported.');
  const offset = match[8], hours = offset === 'Z' ? 0 : Number(offset.slice(1, 3)), minutes = offset === 'Z' ? 0 : Number(offset.slice(4));
  if (hours > 23 || minutes > 59) throw new Error('Offset must have hours 00..23 and minutes 00..59.');
  return date.getTime() - (offset.startsWith('-') ? -1 : 1) * (hours * 60 + minutes) * 60000;
}

export function timestampView(text: string, format: string, zone: string) {
  if (!zone || zone.length > 100) throw new Error('Choose a supported IANA timezone.');
  const value = parseInstant(text, format), date = new Date(value);
  const formatter = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset' });
  const magnitude = BigInt(Math.abs(value)), fraction = String(magnitude % 1000n).padStart(3, '0').replace(/0+$/, '');
  const seconds = `${value < 0 ? '-' : ''}${magnitude / 1000n}${fraction ? `.${fraction}` : ''}`;
  return { utc: date.toISOString(), epochMilliseconds: value, epochSeconds: seconds,
    zone: formatter.resolvedOptions().timeZone, local: formatter.format(date),
    scope: 'Formats one explicit instant using this browser timezone database; does not resolve ambiguous local wall times or change the system clock.' };
}

function cronField(text: string, minimum: number, maximum: number, sunday = false) {
  const clauses = text.split(','), values = new Set<number>();
  if (clauses.length > 32 || (clauses.length > 1 && text.includes('*'))) throw new Error('Use at most 32 numeric list entries; a star-based clause must stand alone.');
  for (const clause of clauses) {
    const match = /^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(clause);
    if (!match) throw new Error('Cron fields support numbers, lists, ascending ranges, */step and range/step only.');
    const [start, finish] = match[1] === '*' ? [minimum, maximum] : match[1].split('-').map(Number);
    const end = finish ?? start, step = match[2] === undefined ? 1 : Number(match[2]);
    if (start < minimum || end > maximum || start > end || step < 1 || step > maximum - minimum + 1
      || (match[2] !== undefined && match[1] !== '*' && finish === undefined)) throw new Error(`Cron field requires ${minimum}..${maximum}, ascending ranges and positive bounded steps.`);
    for (let value = start; value <= end; value += step) values.add(sunday && value === 7 ? 0 : value);
  }
  return { values, star: text.startsWith('*') };
}

export function cronPreview(expression: string, reference: string) {
  if (expression.length > 200) throw new Error('Cron expression limit: 200 characters.');
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error('Use five UTC fields: minute hour day-of-month month day-of-week.');
  const fields = [cronField(parts[0], 0, 59), cronField(parts[1], 0, 23), cronField(parts[2], 1, 31), cronField(parts[3], 1, 12), cronField(parts[4], 0, 7, true)];
  const base = parseInstant(reference, 'iso'), horizon = base + 366 * 86400000, next: string[] = [];
  for (let time = (Math.floor(base / 60000) + 1) * 60000; time <= horizon && next.length < 5; time += 60000) {
    const date = new Date(time), day = fields[2].values.has(date.getUTCDate()), weekday = fields[4].values.has(date.getUTCDay());
    const dayMatches = fields[2].star || fields[4].star ? day && weekday : day || weekday;
    if (fields[0].values.has(date.getUTCMinutes()) && fields[1].values.has(date.getUTCHours()) && fields[3].values.has(date.getUTCMonth() + 1) && dayMatches) next.push(date.toISOString());
  }
  return { expression, timezone: 'UTC', after: new Date(base).toISOString(), next,
    exhausted: next.length < 5, horizonDays: 366, fields: fields.map(field => [...field.values].sort((a, b) => a - b)),
    dayRule: fields[2].star || fields[4].star ? 'DOM AND DOW: at least one field is star-based.' : 'DOM OR DOW: both fields are restricted.',
    scope: 'Strictly future minute instants only. Numeric five-field subset; no names, @aliases, ?, L, W, # or seconds. Preview only: no scheduler is registered.' };
}

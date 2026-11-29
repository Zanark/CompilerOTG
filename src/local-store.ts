import { errorText } from './protocol.ts';

export function createLocalStore<T>(
  key: string, label: string, fallback: T, parse: (text: string) => T,
  serialize: (value: T) => string, report: (message: string, failed: boolean) => void,
) {
  let value = fallback;
  let writable = true;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) value = parse(saved);
  } catch (error) {
    writable = false;
    report(`${label} could not be loaded: ${errorText(error)} Existing data was preserved. Use its explicit reset/clear control before saving again.`, true);
  }
  return {
    get value() { return value; },
    set(next: T) {
      if (!writable) { report(`${label} was not saved: existing unreadable data is protected. Reset/clear it explicitly first.`, true); return false; }
      try {
        const text = serialize(next);
        const checked = parse(text);
        localStorage.setItem(key, text);
        value = checked;
        return true;
      } catch (error) { report(`${label} was not saved: ${errorText(error)} Existing saved data was preserved.`, true); return false; }
    },
    reset() {
      try { localStorage.removeItem(key); value = fallback; writable = true; return true; }
      catch (error) { report(`${label} could not be cleared: ${errorText(error)}`, true); return false; }
    },
  };
}

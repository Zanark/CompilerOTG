import { languages, type LanguageId } from './languages.ts';
import { dsaCatalogue } from './dsa-catalogue.ts';
import { createLocalStore } from './local-store.ts';

export const SNIPPETS_KEY = 'cotg.snippets.v1';
export const DSA_COLLECTION_KEY = 'cotg.dsa-collection.v1';
export interface PersonalSnippet { id: string; name: string; language: LanguageId; source: string }
export interface DsaCollectionState { version: 1; favorites: string[]; recent: string[] }
function record(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid saved object.');
}
export function parseSnippets(text: string): PersonalSnippet[] {
  if (text.length > 160000) throw new Error('Snippet shelf exceeds 160,000 characters.');
  const parsed: unknown = JSON.parse(text);
  record(parsed);
  if (parsed.version !== 1 || !Array.isArray(parsed.snippets) || parsed.snippets.length > 20) throw new Error('Invalid snippet shelf version or count.');
  const ids = new Set<string>();
  return parsed.snippets.map((value: unknown) => {
    record(value);
    const { id, name, language, source } = value;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,60}$/.test(id) || ids.has(id)
      || typeof name !== 'string' || !name.trim() || name.length > 60 || /[\x00-\x1f]/.test(name)
      || !languages.some(item => item.id === language)
      || typeof source !== 'string' || !source.trim() || source.length > 16000) throw new Error('Invalid or duplicate snippet. Limits: 20 fragments, 60-character names, 16,000 characters per fragment.');
    ids.add(id);
    return { id, name, language: language as LanguageId, source };
  });
}
export const serializeSnippets = (snippets: PersonalSnippet[]) => JSON.stringify({ version: 1, snippets });
export function parseDsaCollection(text: string): DsaCollectionState {
  if (text.length > 8000) throw new Error('DSA collection exceeds its storage limit.');
  const parsed: unknown = JSON.parse(text);
  record(parsed);
  const valid = (value: unknown, limit: number): value is string[] => Array.isArray(value) && value.length <= limit
    && new Set(value).size === value.length && value.every(id => typeof id === 'string' && dsaCatalogue.some(entry => entry.id === id));
  if (parsed.version !== 1 || !valid(parsed.favorites, dsaCatalogue.length) || !valid(parsed.recent, 12)) throw new Error('Invalid DSA collection. Unreadable saved preferences are preserved until explicit reset.');
  return { version: 1, favorites: parsed.favorites, recent: parsed.recent };
}
export function createDsaCollection(warn: (message: string) => void) {
  const store = createLocalStore<DsaCollectionState>(
    DSA_COLLECTION_KEY, 'DSA collection', { version: 1, favorites: [], recent: [] }, parseDsaCollection, JSON.stringify,
    message => warn(message),
  );
  const listeners = new Set<() => void>();
  const known = (id: string) => { if (!dsaCatalogue.some(entry => entry.id === id)) throw new Error('Unknown building block.'); };
  function write(next: DsaCollectionState) {
    const saved = store.set(next);
    if (saved) for (const listener of listeners) listener();
    return saved;
  }
  return {
    get value() { return store.value; },
    subscribe(listener: () => void) { listeners.add(listener); },
    pinned(id: string) { return store.value.favorites.includes(id); },
    toggle(id: string) {
      known(id);
      return write({ ...store.value, favorites: store.value.favorites.includes(id) ? store.value.favorites.filter(item => item !== id) : [...store.value.favorites, id] });
    },
    visit(id: string) {
      known(id);
      if (store.value.recent[0] === id) return;
      write({ ...store.value, recent: [id, ...store.value.recent.filter(item => item !== id)].slice(0, 12) });
    },
    reset() {
      if (!store.reset()) return false;
      for (const listener of listeners) listener();
      return true;
    },
  };
}
export type DsaCollection = ReturnType<typeof createDsaCollection>;

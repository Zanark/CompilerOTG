import { isLanguage, languages, type LanguageId } from './languages.ts';

export const STORAGE_KEY = 'cotg.workspace.v1';
export const MAX_SOURCE = 128_000;
export const MAX_INPUT = 64_000;
export const MAX_IMPORT = 2_000_000;
export interface Document { source: string; stdin: string }
export interface Workspace {
  version: 1;
  active: LanguageId;
  theme: 'dark' | 'light';
  documents: Record<LanguageId, Document>;
}
export function newWorkspace(): Workspace {
  return {
    version: 1,
    active: 'javascript',
    theme: 'dark',
    documents: Object.fromEntries(languages.map(language => [
      language.id, { source: language.sample, stdin: '' },
    ])) as Record<LanguageId, Document>,
  };
}
export function parseWorkspace(text: string): Workspace {
  if (text.length > MAX_IMPORT) throw new Error('Project exceeds the 2 MB import limit.');
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') throw new Error('Not a CompilerOnTheGo project.');
  const candidate = value as Partial<Workspace>;
  if (candidate.version !== 1 || !isLanguage(candidate.active)
    || !['dark', 'light'].includes(candidate.theme ?? '')
    || !candidate.documents || typeof candidate.documents !== 'object') {
    throw new Error('Invalid project format or unsupported version.');
  }
  const result = newWorkspace();
  for (const language of languages) {
    const document = candidate.documents[language.id];
    if (!document || typeof document.source !== 'string' || typeof document.stdin !== 'string'
      || document.source.length > MAX_SOURCE || document.stdin.length > MAX_INPUT) {
      throw new Error(`Invalid or oversized ${language.name} document.`);
    }
    result.documents[language.id] = { source: document.source, stdin: document.stdin };
  }
  result.active = candidate.active;
  result.theme = candidate.theme as Workspace['theme'];
  return result;
}

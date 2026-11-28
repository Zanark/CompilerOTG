import { isLanguage, languageFor, languages, type LanguageId } from './languages.ts';
import { isEditorTheme, type EditorTheme } from './editor-themes.ts';

export const STORAGE_KEY = 'cotg.workspace.v1';
export const MAX_SOURCE = 128_000;
export const MAX_INPUT = 64_000;
export const MAX_IMPORT = 2_000_000;
export interface Document { source: string; stdin: string; breakpoints?: number[] }
export interface CodeTab {
  id: string;
  name?: string;
  active: LanguageId;
  documents: Record<LanguageId, Document>;
}
export interface Workspace {
  version: 1;
  name?: string;
  primaryClosed?: boolean;
  active: LanguageId;
  theme: 'dark' | 'light';
  editorTheme?: EditorTheme;
  documents: Record<LanguageId, Document>;
  tabs?: CodeTab[];
  activeTab?: string;
}
export function parseTabName(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Tab name must be text.');
  const name = value.trim();
  if (!name || name.length > 80 || /[<>:"/\\|?*\x00-\x1f\x7f]/.test(name)
    || name.endsWith('.') || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) {
    throw new Error('Use 1-80 filename characters, without paths, trailing dots or reserved device names.');
  }
  return name;
}
export function tabFilename(tab: Pick<CodeTab, 'active' | 'name'>): string {
  const file = languageFor(tab.active).file;
  return tab.name ? `${tab.name}${file.slice(file.lastIndexOf('.'))}` : file;
}
export function newWorkspace(): Workspace {
  return {
    version: 1,
    active: 'javascript',
    theme: 'dark',
    editorTheme: 'auto',
    documents: Object.fromEntries(languages.map(language => [
      language.id, { source: language.sample, stdin: '' },
    ])) as Record<LanguageId, Document>,
  };
}
export function serializeWorkspace(workspace: Workspace) {
  const text = JSON.stringify(workspace, null, 2);
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT) {
    throw new Error('Project exceeds the 2 MB import limit. Reduce code/input or close unneeded tabs.');
  }
  return text;
}
function parseDocuments(documents: Workspace['documents'], active: LanguageId) {
  const result = newWorkspace().documents;
  for (const language of languages) {
    const document = Object.hasOwn(documents, language.id) ? documents[language.id] : undefined;
    if (document === undefined && 'addedDocument' in language && active !== language.id) continue;
    if (!document || typeof document.source !== 'string' || typeof document.stdin !== 'string'
      || document.source.length > MAX_SOURCE || document.stdin.length > MAX_INPUT) {
      throw new Error(`Invalid or oversized ${language.name} document.`);
    }
    result[language.id] = { source: document.source, stdin: document.stdin };
    if (document.breakpoints !== undefined) {
      const points = document.breakpoints;
      const lines = document.source.split('\n').length;
      if (!Array.isArray(points) || points.length > 1000
        || points.some(line => !Number.isInteger(line) || line < 1 || line > lines)
        || new Set(points).size !== points.length) throw new Error(`Invalid ${language.name} breakpoints.`);
      result[language.id].breakpoints = [...points].sort((a, b) => a - b);
    }
  }
  return result;
}
export function parseWorkspace(text: string): Workspace {
  if (text.length > MAX_IMPORT) throw new Error('Project exceeds the 2 MB import limit.');
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') throw new Error('Not a CompilerOTG project.');
  const candidate = value as Partial<Workspace>;
  const savedTheme: unknown = candidate.editorTheme;
  const editorTheme = savedTheme === 'paper' || savedTheme === 'paper-dark' ? 'auto'
    : savedTheme === 'campfire' || savedTheme === 'midnight-light' ? 'campfire-light' : savedTheme;
  if (candidate.version !== 1 || !isLanguage(candidate.active)
    || !['dark', 'light'].includes(candidate.theme ?? '')
    || (editorTheme !== undefined && !isEditorTheme(editorTheme))
    || !candidate.documents || typeof candidate.documents !== 'object') {
    throw new Error('Invalid project format or unsupported version.');
  }
  const result = newWorkspace();
  if (candidate.name !== undefined) result.name = parseTabName(candidate.name);
  if (candidate.primaryClosed !== undefined) {
    if (typeof candidate.primaryClosed !== 'boolean') throw new Error('Invalid original tab state.');
    result.primaryClosed = candidate.primaryClosed;
  }
  result.documents = parseDocuments(candidate.documents, candidate.active);
  if (candidate.tabs !== undefined) {
    if (!Array.isArray(candidate.tabs)) throw new Error('Invalid code tabs.');
    const ids = new Set<string>();
    result.tabs = candidate.tabs.map((tab: unknown) => {
      if (!tab || typeof tab !== 'object') throw new Error('Invalid code tab.');
      const entry = tab as Partial<CodeTab>;
      if (typeof entry.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(entry.id)
        || entry.id === 'primary' || ids.has(entry.id) || !isLanguage(entry.active)
        || !entry.documents || typeof entry.documents !== 'object') throw new Error('Invalid or duplicate code tab.');
      ids.add(entry.id);
      return {
        id: entry.id, active: entry.active, documents: parseDocuments(entry.documents, entry.active),
        ...(entry.name !== undefined ? { name: parseTabName(entry.name) } : {}),
      };
    });
    if (candidate.activeTab !== undefined) {
      if (typeof candidate.activeTab !== 'string' || !ids.has(candidate.activeTab)) throw new Error('Invalid active code tab.');
      result.activeTab = candidate.activeTab;
    }
  } else if (candidate.activeTab !== undefined) throw new Error('Active code tab is missing.');
  if (result.primaryClosed && result.tabs?.length && !result.activeTab) throw new Error('Active code tab is missing.');
  result.active = candidate.active;
  result.theme = candidate.theme as Workspace['theme'];
  result.editorTheme = editorTheme ?? 'auto';
  return result;
}

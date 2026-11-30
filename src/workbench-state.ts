import { isLanguage, type LanguageId } from './languages.ts';
import { MAX_SOURCE, parseTabName, parseWorkspace, type Workspace } from './workspace.ts';

export const EDITOR_SETTINGS_KEY = 'cotg.editor.v1';
export const CHECKPOINTS_KEY = 'cotg.checkpoints.v1';
export const MAX_CHECKPOINTS = 6;
export const MAX_CHECKPOINT_BYTES = 2_000_000;
export const MAX_SOURCE_FILES = 16;
export interface EditorPreferences {
  version: 1;
  fontSize: number;
  wordWrap: boolean;
  consoleWordWrap: boolean;
  debuggerWordWrap: boolean;
  minimap: boolean;
  whitespace: boolean;
  lineNumbers: 'on' | 'relative' | 'off';
}
export const defaultEditorPreferences: EditorPreferences = {
  version: 1, fontSize: 14, wordWrap: false, consoleWordWrap: true, debuggerWordWrap: true,
  minimap: false, whitespace: false, lineNumbers: 'on',
};
export function parseEditorPreferences(text: string): EditorPreferences {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') throw new Error('Invalid editor settings.');
  const entry = value as Partial<EditorPreferences>;
  if (entry.version !== 1 || typeof entry.fontSize !== 'number'
    || !Number.isInteger(entry.fontSize) || entry.fontSize < 11 || entry.fontSize > 24
    || typeof entry.wordWrap !== 'boolean' || typeof entry.minimap !== 'boolean'
    || (entry.consoleWordWrap !== undefined && typeof entry.consoleWordWrap !== 'boolean')
    || (entry.debuggerWordWrap !== undefined && typeof entry.debuggerWordWrap !== 'boolean')
    || typeof entry.whitespace !== 'boolean'
    || !['on', 'relative', 'off'].some(mode => mode === entry.lineNumbers)) {
    throw new Error('Invalid editor settings.');
  }
  return {
    version: 1, fontSize: entry.fontSize, wordWrap: entry.wordWrap,
    consoleWordWrap: entry.consoleWordWrap ?? true, debuggerWordWrap: entry.debuggerWordWrap ?? true,
    minimap: entry.minimap, whitespace: entry.whitespace, lineNumbers: entry.lineNumbers!,
  };
}
export interface SourceDocument { name: string; language: LanguageId; source: string }
const extensions: Record<string, LanguageId> = {
  js: 'javascript', ts: 'typescript', py: 'python', c: 'c', cpp: 'cpp',
  cs: 'csharp', java: 'java', php: 'php', lua: 'lua', sql: 'sql',
};
export function parseSourceDocument(filename: string, source: string): SourceDocument {
  const dot = filename.lastIndexOf('.');
  const extension = filename.slice(dot + 1).toLowerCase();
  const language = Object.hasOwn(extensions, extension) ? extensions[extension] : undefined;
  if (dot < 1 || !isLanguage(language)) {
    throw new Error(`Unsupported source file "${filename}". Use .js, .ts, .py, .c, .cpp, .cs, .java, .php, .lua or .sql; JSON backups use Import project.`);
  }
  const name = parseTabName(filename.slice(0, dot));
  if (source.length > MAX_SOURCE || source.includes('\0')) {
    throw new Error(`"${filename}" is binary or exceeds the 128,000-character source limit.`);
  }
  return { name, language, source };
}
export interface Checkpoint { id: string; label: string; createdAt: string; project: Workspace }
export function checkpointLabel(value: string) {
  const label = value.trim();
  if (!label || label.length > 60 || /[\x00-\x1f\x7f]/.test(label)) {
    throw new Error('Use a checkpoint name of 1-60 characters without control characters.');
  }
  return label;
}
export function parseCheckpoints(text: string): Checkpoint[] {
  if (new TextEncoder().encode(text).byteLength > MAX_CHECKPOINT_BYTES) throw new Error('Checkpoint history exceeds 2 MB.');
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object') throw new Error('Invalid checkpoint history.');
  const store = value as { version?: unknown; entries?: unknown };
  if (store.version !== 1 || !Array.isArray(store.entries) || store.entries.length > MAX_CHECKPOINTS) {
    throw new Error('Invalid checkpoint history or more than six checkpoints.');
  }
  const ids = new Set<string>();
  return store.entries.map((item: unknown) => {
    if (!item || typeof item !== 'object') throw new Error('Invalid checkpoint.');
    const entry = item as Partial<Checkpoint>;
    if (typeof entry.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(entry.id) || ids.has(entry.id)
      || typeof entry.label !== 'string' || typeof entry.createdAt !== 'string'
      || !Number.isFinite(Date.parse(entry.createdAt)) || new Date(entry.createdAt).toISOString() !== entry.createdAt
      || !entry.project || typeof entry.project !== 'object') throw new Error('Invalid checkpoint.');
    ids.add(entry.id);
    return {
      id: entry.id, label: checkpointLabel(entry.label), createdAt: entry.createdAt,
      project: parseWorkspace(JSON.stringify(entry.project)),
    };
  });
}
export function serializeCheckpoints(entries: Checkpoint[]) {
  const text = JSON.stringify({ version: 1, entries });
  parseCheckpoints(text);
  return text;
}

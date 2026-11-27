import type { LanguageId } from './languages.ts';
export const OUTPUT_LIMIT = 64_000;
export const EXECUTION_MS = 15_000;
export const STARTUP_MS = 240_000;
export interface RunRequest { language: LanguageId; source: string; stdin: string; base: string }
export type RunEvent =
  | { type: 'status'; text: string }
  | { type: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | { type: 'running' }
  | { type: 'done'; exitCode: number }
  | { type: 'error'; text: string };
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
export function isRunEvent(value: unknown): value is RunEvent {
  if (!value || typeof value !== 'object') return false;
  const event = value as Record<string, unknown>;
  if (event.type === 'running') return true;
  if (event.type === 'done') return Number.isInteger(event.exitCode);
  if (event.type === 'status' || event.type === 'error') return typeof event.text === 'string';
  return event.type === 'output' && typeof event.text === 'string'
    && (event.stream === 'stdout' || event.stream === 'stderr');
}

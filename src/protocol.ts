import type { LanguageId } from './languages.ts';
export const OUTPUT_LIMIT = 64_000;
export const EXECUTION_MS = 15_000;
export const STARTUP_MS = 240_000;
export interface RunRequest { language: LanguageId; source: string; stdin: string; base: string; debug?: boolean; breakpoints?: number[] }
export interface DebugSnapshot { line: number; column: number; variables: { name: string; value: string }[] }
export interface DebugCommand { type: 'continue' | 'step' | 'pause' }
export interface SourceDiagnostic { line: number; column: number; message: string }
export type RunEvent =
  | { type: 'status'; text: string }
  | { type: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | { type: 'running' }
  | ({ type: 'diagnostic' } & SourceDiagnostic)
  | ({ type: 'paused' } & DebugSnapshot)
  | { type: 'done'; exitCode: number }
  | { type: 'error'; text: string };
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
export function isRunEvent(value: unknown): value is RunEvent {
  if (!value || typeof value !== 'object') return false;
  const event = value as Record<string, unknown>;
  if (event.type === 'running') return true;
  if (event.type === 'diagnostic') return Number.isInteger(event.line) && Number(event.line) > 0
    && Number.isInteger(event.column) && Number(event.column) > 0
    && typeof event.message === 'string' && event.message.length <= 4096;
  if (event.type === 'paused') return Number.isInteger(event.line) && Number(event.line) > 0
    && Number.isInteger(event.column) && Number(event.column) > 0 && Array.isArray(event.variables)
    && event.variables.length <= 80 && event.variables.every((item: unknown) =>
      !!item && typeof item === 'object' && typeof (item as Record<string, unknown>).name === 'string'
      && typeof (item as Record<string, unknown>).value === 'string');
  if (event.type === 'done') return Number.isInteger(event.exitCode);
  if (event.type === 'status' || event.type === 'error') return typeof event.text === 'string';
  return event.type === 'output' && typeof event.text === 'string'
    && (event.stream === 'stdout' || event.stream === 'stderr');
}

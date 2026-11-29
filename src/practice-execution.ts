import { Execution } from './execution.ts';
import { OUTPUT_LIMIT, type RunRequest } from './protocol.ts';

export interface PracticeInput { name: string; stdin: string }
export interface PracticeCase extends PracticeInput { expected: string }
export interface PracticeSample {
  stdout: string;
  stderr: string;
  exitCode?: number;
  error?: string;
  startupMs: number;
  activeMs?: number;
  totalMs: number;
}
export type ComparisonMode = 'exact' | 'final-whitespace';

function caseInputs(text: string, maximum: number) {
  if (text.length > 128_000) throw new Error('Case JSON is limited to 128,000 characters.');
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed) || !parsed.length || parsed.length > maximum) throw new Error(`Supply an array of 1..${maximum} cases.`);
  return parsed.map((item: unknown, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Case ${index + 1} must be an object.`);
    const data = item as Record<string, unknown>, name = data.name ?? `Case ${index + 1}`;
    if (typeof name !== 'string' || !name.trim() || name.length > 60) throw new Error(`Case ${index + 1} needs a name of 1..60 characters.`);
    if (typeof data.stdin !== 'string' || data.stdin.length > OUTPUT_LIMIT) throw new Error(`Case ${index + 1} requires a stdin string of at most 64,000 characters.`);
    return { name, stdin: data.stdin, data };
  });
}

export function parsePracticeInputs(text: string): PracticeInput[] {
  return caseInputs(text, 4).map(({ name, stdin }) => ({ name, stdin }));
}

export function parsePracticeCases(text: string): PracticeCase[] {
  return caseInputs(text, 8).map(({ name, stdin, data }, index) => {
    if (typeof data.expected !== 'string' || data.expected.length > OUTPUT_LIMIT) throw new Error(`Case ${index + 1} requires an expected string of at most 64,000 characters.`);
    return { name, stdin, expected: data.expected };
  });
}

export function normalizePracticeOutput(text: string, mode: ComparisonMode): string {
  if (mode === 'exact') return text;
  if (mode !== 'final-whitespace') throw new Error('Choose a supported output comparison.');
  return text.replace(/\r\n?/g, '\n').trimEnd();
}

export function comparePracticeOutput(actual: string, expected: string, mode: ComparisonMode): boolean {
  return normalizePracticeOutput(actual, mode) === normalizePracticeOutput(expected, mode);
}

export function summarizePracticeSamples(samples: PracticeSample[]) {
  if (!samples.length || samples.some(sample => sample.error || sample.exitCode !== 0 || sample.activeMs === undefined
    || [sample.startupMs, sample.activeMs, sample.totalMs].some(value => !Number.isFinite(value) || value < 0))) {
    throw new Error('A benchmark needs successful runs with real Running and completion events; failed or incomplete runs have no summary.');
  }
  const summarize = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b), middle = Math.floor(sorted.length / 2);
    return { min: sorted[0], median: sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2, max: sorted.at(-1)! };
  };
  return {
    startupMs: summarize(samples.map(sample => sample.startupMs)),
    activeMs: summarize(samples.map(sample => sample.activeMs!)),
    totalMs: summarize(samples.map(sample => sample.totalMs)),
  };
}

export function executePractice(request: RunRequest, signal: AbortSignal, status: (text: string) => void): Promise<PracticeSample> {
  if (request.language === 'java') return Promise.reject(new Error('Java is editor-only; no qualified execution provider is available.'));
  return new Promise((resolve, reject) => {
    const execution = new Execution(), started = performance.now();
    let runningAt: number | undefined, stdout = '', stderr = '', settled = false;
    const abort = () => {
      if (settled) return;
      settled = true; execution.dispose(); signal.removeEventListener('abort', abort);
      reject(new DOMException('Practice execution cancelled.', 'AbortError'));
    };
    const complete = (terminal: { exitCode: number } | { error: string }) => {
      if (settled) return;
      settled = true; execution.dispose(); signal.removeEventListener('abort', abort);
      const ended = performance.now();
      resolve({ stdout, stderr, ...terminal, startupMs: (runningAt ?? ended) - started,
        activeMs: runningAt === undefined ? undefined : ended - runningAt, totalMs: ended - started });
    };
    if (signal.aborted) { abort(); return; }
    signal.addEventListener('abort', abort, { once: true });
    try {
      execution.start({ ...request, debug: false, breakpoints: [] }, event => {
        if (settled) return;
        if (event.type === 'status') status(event.text);
        if (event.type === 'running') { runningAt ??= performance.now(); status('Running on your device...'); }
        if (event.type === 'output') {
          if (stdout.length + stderr.length + event.text.length > OUTPUT_LIMIT) { complete({ error: 'Output exceeded 64,000 characters.' }); return; }
          if (event.stream === 'stdout') stdout += event.text;
          else stderr += event.text;
        }
        if (event.type === 'done') complete({ exitCode: event.exitCode });
        if (event.type === 'error') complete({ error: event.text });
      });
    } catch (error) {
      settled = true; execution.dispose(); signal.removeEventListener('abort', abort); reject(error);
    }
  });
}

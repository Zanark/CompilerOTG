import type { LanguageId } from './languages.ts';

export function formatDocument(language: LanguageId, source: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./format-worker.ts', import.meta.url), { type: 'module' });
    const finish = (error?: string, code?: string) => {
      clearTimeout(timer);
      worker.terminate();
      if (error) reject(new Error(error));
      else if (code !== undefined) resolve(code);
      else reject(new Error('Formatter returned no code.'));
    };
    const timer = setTimeout(() => finish('Formatting exceeded 30 seconds. Your code was not changed.'), 30_000);
    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (data && typeof data === 'object' && 'code' in data && typeof data.code === 'string') finish(undefined, data.code);
      else if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') finish(data.error);
      else finish('Invalid formatter response.');
    };
    worker.onerror = event => finish(event.message || 'Formatter worker failed to load.');
    worker.onmessageerror = () => finish('Formatter response could not be read.');
    worker.postMessage({ language, source });
  });
}

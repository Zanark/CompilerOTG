import { LEAST_UPPER_BOUND, originalPositionFor, TraceMap } from '@jridgewell/trace-mapping';
import type { LanguageId } from './languages.ts';
import type { SourceDiagnostic } from './protocol.ts';

export function diagnosticsFromStderr(language: LanguageId, stderr: string, lineOffset = 0, sourceMap?: string): SourceDiagnostic[] {
  const text = stderr.replace(/\u001b\[[0-9;]*m/g, '');
  const diagnostics: SourceDiagnostic[] = [];
  if (language === 'c' || language === 'cpp') {
    for (const match of text.matchAll(/(?:^|\n)\/?main\.(?:c|cpp):(\d+):(\d+): (?:fatal )?error: ([^\n]+)/g)) {
      diagnostics.push({ line: Number(match[1]), column: Number(match[2]), message: match[3] });
    }
  } else if (language === 'python') {
    const frame = [...text.matchAll(/File "\/?main\.py", line (\d+)/g)].at(-1);
    if (frame) diagnostics.push({ line: Number(frame[1]), column: 1, message: text.trim().split('\n').at(-1) ?? 'Python error' });
  } else if (language === 'csharp') {
    for (const match of text.matchAll(/\bin (?:[^\n]*[\\/])?Program\.cs:line (\d+)/g)) {
      diagnostics.push({ line: Number(match[1]), column: 1, message: text.trim().split('\n')[0] });
    }
  } else if (language === 'php') {
    const frame = /\b(?:Fatal|Parse) error:[^\n]*\bin \/?main\.php(?::| on line )(\d+)/.exec(text);
    if (frame) diagnostics.push({ line: Number(frame[1]), column: 1, message: text.trim().split('\n')[0] });
  } else if (language === 'lua') {
    const frame = /(?:^|[\s:])\/?main\.lua:(\d+):/.exec(text);
    if (frame) diagnostics.push({ line: Number(frame[1]), column: 1, message: text.trim().split('\n')[0] });
  } else if (language === 'sql') {
    const frame = /(?:Error: near line |(?:Parse error|Runtime error) near line )(\d+):/.exec(text);
    if (frame) diagnostics.push({ line: Number(frame[1]), column: 1, message: text.trim().split('\n')[0] });
  } else if (language === 'javascript' || language === 'typescript') {
    const frame = /(?:\/?main\.js|<eval>|<input>):(\d+)(?::(\d+))?/.exec(text);
    if (frame) {
      let line = Number(frame[1]) - lineOffset, column = Number(frame[2] ?? 1);
      if (sourceMap && line > 0) {
        const original = originalPositionFor(new TraceMap(sourceMap), { line, column: column - 1, bias: LEAST_UPPER_BOUND });
        if (original.line === null) return [];
        line = original.line;
        column = (original.column ?? 0) + 1;
      }
      if (line > 0) diagnostics.push({ line, column, message: text.trim().split('\n')[0] });
    }
  }
  return diagnostics.filter(item => Number.isInteger(item.line) && item.line > 0
    && Number.isInteger(item.column) && item.column > 0).slice(0, 20)
    .map(item => ({ ...item, message: item.message.slice(0, 4096) }));
}

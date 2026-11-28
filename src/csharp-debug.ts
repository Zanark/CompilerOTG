import helper from './csharp-debug-runtime.cs?raw';
import type { Compiler } from './csharp-worker.ts';
import { isRunEvent, type DebugCommand, type RunEvent, type RunRequest } from './protocol.ts';

export function createCSharpDebug(request: RunRequest, send: (event: RunEvent) => void) {
  let paused = false;
  let resume = 0;
  Reflect.set(globalThis, '__cotgDebugMode', request.breakpoints?.length ? 0 : 1);
  Reflect.set(globalThis, '__cotgDebugResume', resume);
  Object.defineProperty(globalThis, '__cotgDebugSnapshot', {
    configurable: true,
    set(text: unknown) {
      if (typeof text !== 'string') throw new Error('Invalid C# debug snapshot.');
      const event: unknown = { ...JSON.parse(text), type: 'paused' };
      if (!isRunEvent(event) || event.type !== 'paused') throw new Error('Invalid C# debug snapshot.');
      paused = true;
      send(event);
    },
  });
  return {
    command(command: DebugCommand) {
      if (command.type === 'pause' && !paused) Reflect.set(globalThis, '__cotgDebugMode', 2);
      if (paused && (command.type === 'continue' || command.type === 'step')) {
        paused = false;
        Reflect.set(globalThis, '__cotgDebugMode', command.type === 'step' ? 1 : 0);
        Reflect.set(globalThis, '__cotgDebugResume', ++resume);
        send({ type: 'running' });
      }
    },
    async instrument(compiler: Compiler) {
      send({ type: 'status', text: 'Preparing C# source checkpoints and live locals…' });
      const response = await fetch(new URL('runtimes/debug/CompilerOTG.Instrumentation.dll', request.base), { credentials: 'omit' });
      if (!response.ok) throw new Error(`C# debugger download failed: HTTP ${response.status}.`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      await compiler.addDll('CompilerOTG.Instrumentation.dll', bytes);
      const image = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
      const result = await compiler.invoke(image, 'CompilerOTG.DebugSource', 'Instrument', [request.source]);
      if (!result.success || typeof result.result !== 'string') {
        throw new Error(result.error?.message ?? 'C# debug instrumentation failed. Use normal Run.');
      }
      const parsed: unknown = JSON.parse(result.result);
      if (!parsed || typeof parsed !== 'object' || !('source' in parsed) || typeof parsed.source !== 'string'
        || !('lines' in parsed) || !Array.isArray(parsed.lines) || !parsed.lines.every(Number.isInteger)) {
        throw new Error('C# debugger returned an invalid source map.');
      }
      const executable = new Set(parsed.lines);
      const unbound = request.breakpoints?.filter(line => !executable.has(line)) ?? [];
      if (unbound.length) throw new Error(`No executable debug statement on line(s) ${unbound.join(', ')}. Move the breakpoint onto a statement.`);
      return [
        { path: 'Program.cs', text: parsed.source },
        { path: '__CotgDebug.cs', text: helper.replace('/*BREAKPOINTS*/', (request.breakpoints ?? []).join(',')) },
      ];
    },
  };
}

import { CppDebugMachine, type CppEngine } from './cpp-debug-machine.ts';
import { errorText, OUTPUT_LIMIT, type DebugCommand, type RunEvent, type RunRequest } from './protocol.ts';

declare function importScripts(...urls: string[]): void;

const send = (event: RunEvent) => postMessage(event);
let machine: CppDebugMachine | undefined;
let mode: 'continue' | 'step' = 'step';
let paused = false;
let finished = false;
function advance() {
  if (!machine || finished || paused) return;
  try {
    const result = machine.advance(mode);
    if (result.type === 'done') {
      finished = true;
      send(result);
    } else if (result.type === 'paused') {
      paused = true;
      send({ type: 'paused', ...result.snapshot });
    } else setTimeout(advance, 0);
  } catch (error) {
    finished = true;
    send({ type: 'error', text: `C/C++ Debug: ${errorText(error)}\nThis is the JSCPP educational subset, not Clang. Use normal Run for full compiler support.` });
  }
}
onmessage = ({ data }: MessageEvent<RunRequest | DebugCommand>) => {
  if ('type' in data) {
    if (data.type === 'pause') mode = 'step';
    else if (paused) {
      mode = data.type;
      paused = false;
      send({ type: 'running' });
      advance();
    }
    return;
  }
  try {
    send({ type: 'status', text: 'Loading C/C++ educational debugger… Normal Run uses Clang.' });
    // The pinned UMD bundle exports its library only in its browser branch.
    // Keep this compatibility object private to initialization in this classic worker.
    const window = { document: {}, JSCPP: undefined as CppEngine | undefined };
    Reflect.set(globalThis, 'window', window);
    try { importScripts(new URL('runtimes/jscpp/JSCPP.debug.js', data.base).href); }
    finally { Reflect.deleteProperty(globalThis, 'window'); }
    if (!window.JSCPP) throw new Error('C/C++ debugger library did not load.');
    let output = 0;
    send({ type: 'running' });
    machine = new CppDebugMachine(window.JSCPP, data.source, data.stdin, data.breakpoints ?? [], text => {
      output += text.length;
      if (output > OUTPUT_LIMIT) throw new Error('Output limit reached (64,000 characters).');
      send({ type: 'output', stream: 'stdout', text });
    });
    mode = data.breakpoints?.length ? 'continue' : 'step';
    advance();
  } catch (error) {
    finished = true;
    send({ type: 'error', text: `C/C++ Debug: ${errorText(error)}\nUse normal Run for unsupported C/C++ syntax and libraries.` });
  }
};

import { DebugMachine } from './debug-machine.ts';
import { errorText, type DebugCommand, type RunEvent, type RunRequest } from './protocol.ts';

let machine: DebugMachine | undefined;
let mode: 'continue' | 'step' = 'continue';
let paused = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const send = (event: RunEvent) => postMessage(event);
function tick() {
  try {
    const result = machine!.advance(mode);
    if (result === 'done') {
      machine = undefined;
      send({ type: 'done', exitCode: 0 });
    } else if (result === 'yield') {
      timer = setTimeout(tick, 0);
    } else {
      paused = true;
      send({ type: 'paused', ...result });
    }
  } catch (error) {
    machine = undefined;
    send({ type: 'error', text: `Debug failed: ${errorText(error)}` });
  }
}
self.onmessage = ({ data }: MessageEvent<RunRequest | DebugCommand>) => {
  if ('type' in data) {
    if (!machine) return;
    if (data.type === 'pause' && !paused) {
      clearTimeout(timer);
      paused = true;
      send({ type: 'paused', ...machine.snapshot() });
    } else if ((data.type === 'continue' || data.type === 'step') && paused) {
      paused = false;
      mode = data.type;
      send({ type: 'running' });
      tick();
    }
    return;
  }
  try {
    if (data.language !== 'javascript' && data.language !== 'typescript') throw new Error('Debugging is available only for JavaScript and TypeScript.');
    mode = data.breakpoints?.length ? 'continue' : 'step';
    machine = new DebugMachine(data.source, data.language, data.stdin, data.breakpoints ?? [], (text, stream) => send({ type: 'output', text, stream }));
    send({ type: 'running' });
    tick();
  } catch (error) { send({ type: 'error', text: `Debug failed: ${errorText(error)}` }); }
};

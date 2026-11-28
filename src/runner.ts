import wasiWorkerUrl from './wasi-worker.ts?worker&url';
import csharpWorkerUrl from './csharp-worker.ts?worker&url';
import debugWorkerUrl from './debug-worker.ts?worker&url';
import cppDebugWorkerUrl from './cpp-debug-worker.ts?worker&url';
import luaWorkerUrl from './lua-worker.ts?worker&url';
import { isLanguage, supportsDebug } from './languages.ts';
import { errorText, OUTPUT_LIMIT, type RunEvent, type RunRequest } from './protocol.ts';

let accepted = false;
addEventListener('message', async event => {
  if (accepted || event.source !== parent || !event.ports[0]) return;
  const request = event.data as RunRequest;
  if (!isLanguage(request.language) || typeof request.source !== 'string' || typeof request.stdin !== 'string') return;
  accepted = true;
  const port = event.ports[0];
  const send = (message: RunEvent) => port.postMessage(message);
  let output = 0;
  const boundedSend = (message: RunEvent) => {
    if (message.type === 'output') {
      const remaining = OUTPUT_LIMIT - output;
      output += message.text.length;
      if (remaining > 0) send({ ...message, text: message.text.slice(0, remaining) });
      if (output > OUTPUT_LIMIT) {
        send({ type: 'error', text: 'Output limit reached (64,000 characters).' });
        return;
      }
    } else send(message);
  };
  try {
    if (request.language === 'java') {
      throw new Error('Java execution is unavailable until an isolated runtime is verified.');
    }
    if (request.debug && !supportsDebug(request.language)) {
      throw new Error('No qualified debugger is available for this language.');
    }
    const url = new URL(request.language === 'csharp' ? csharpWorkerUrl
      : request.debug ? (request.language === 'c' || request.language === 'cpp' ? cppDebugWorkerUrl : debugWorkerUrl)
      : request.language === 'lua' ? luaWorkerUrl : wasiWorkerUrl, location.href);
    const bootstrap = URL.createObjectURL(new Blob([
      `onmessage = async event => {
        const pending = [event];
        const queue = event => pending.push(event);
        onmessage = queue;
        try {
          await import(${JSON.stringify(url.href)});
          if (!onmessage || onmessage === queue) throw new Error("Runtime module has no request handler.");
          const handle = onmessage;
          for (const queued of pending) handle.call(self, queued);
        } catch (error) {
          postMessage({type:"error",text:"Runtime module failed: " + error.message});
        }
      };`,
    ], { type: 'text/javascript' }));
    const worker = new Worker(bootstrap);
    worker.onmessage = event => boundedSend(event.data);
    worker.onerror = event => send({ type: 'error', text: event.message || 'Browser runtime worker failed to load.' });
    port.onmessage = ({ data }) => {
      if (request.debug && data && ['continue', 'step', 'pause'].includes(data.type)) worker.postMessage({ type: data.type });
    };
    worker.postMessage(request);
    addEventListener('pagehide', () => { worker.terminate(); URL.revokeObjectURL(bootstrap); }, { once: true });
  } catch (error) { send({ type: 'error', text: errorText(error) }); }
}, { once: false });

import { EXECUTION_MS, STARTUP_MS, isRunEvent, type DebugCommand, type RunEvent, type RunRequest } from './protocol.ts';

export class Execution {
  private frame?: HTMLIFrameElement;
  private port?: MessagePort;
  private timer?: ReturnType<typeof setTimeout>;
  start(request: RunRequest, receive: (event: RunEvent) => void) {
    this.dispose();
    const frame = document.createElement('iframe');
    frame.sandbox.add('allow-scripts');
    frame.title = 'Isolated code execution';
    frame.hidden = true;
    frame.referrerPolicy = 'no-referrer';
    const channel = new MessageChannel();
    this.frame = frame;
    this.port = channel.port1;
    let remaining = EXECUTION_MS;
    let activeSince: number | undefined;
    const timeout = (ms: number, message: string) => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        this.dispose();
        receive({ type: 'error', text: message });
      }, ms);
    };
    channel.port1.onmessage = event => {
      if (!isRunEvent(event.data)) return;
      const message = event.data;
      if (message.type === 'running' && activeSince === undefined) {
        activeSince = performance.now();
        timeout(remaining, 'Execution stopped after 15 seconds of active execution.');
      }
      if (message.type === 'paused') {
        if (!request.debug) return;
        if (activeSince !== undefined) remaining = Math.max(0, remaining - (performance.now() - activeSince));
        activeSince = undefined;
        clearTimeout(this.timer);
      }
      if (message.type === 'done' || message.type === 'error') this.dispose();
      receive(message);
    };
    frame.onload = () => frame.contentWindow?.postMessage(request, '*', [channel.port2]);
    frame.src = new URL('runner.html', request.base).href;
    document.body.append(frame);
    timeout(STARTUP_MS, 'Compiler startup exceeded four minutes. Check your connection and retry.');
  }
  command(command: DebugCommand['type']) { this.port?.postMessage({ type: command }); }
  dispose() {
    clearTimeout(this.timer);
    this.port?.close();
    this.port = undefined;
    this.frame?.remove();
    this.frame = undefined;
  }
}

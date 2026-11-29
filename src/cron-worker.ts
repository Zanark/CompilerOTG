import { cronPreview } from './time-tools.ts';
import { errorText } from './protocol.ts';

export type CronResult = ReturnType<typeof cronPreview> | { error: string };
self.addEventListener('message', (event: MessageEvent<{ expression: string; reference: string }>) => {
  try { self.postMessage(cronPreview(event.data.expression, event.data.reference) satisfies CronResult); }
  catch (error) { self.postMessage({ error: errorText(error) } satisfies CronResult); }
});

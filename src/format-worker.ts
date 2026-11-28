import { formatCode } from './format-code.ts';
import { errorText } from './protocol.ts';
import { isLanguage } from './languages.ts';

onmessage = async ({ data }: MessageEvent<unknown>) => {
  try {
    if (!data || typeof data !== 'object' || !('language' in data) || !isLanguage(data.language)
      || !('source' in data) || typeof data.source !== 'string') throw new Error('Invalid format request.');
    postMessage({ code: await formatCode(data.language, data.source) });
  } catch (error) { postMessage({ error: errorText(error) }); }
};

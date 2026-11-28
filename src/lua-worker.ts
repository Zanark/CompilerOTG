import { LuaFactory } from 'wasmoon';
import { errorText, OUTPUT_LIMIT, type RunEvent, type RunRequest } from './protocol.ts';
import { diagnosticsFromStderr } from './run-diagnostics.ts';

const send = (event: RunEvent) => postMessage(event);

onmessage = async ({ data }: MessageEvent<RunRequest>) => {
  try {
    send({ type: 'status', text: 'Loading Lua compiler…' });
    const factory = new LuaFactory(new URL('runtimes/lua/glue.wasm', data.base).href);
    const { module } = await factory.getLuaModule();
    const fs = module.FS;
    const input = new TextEncoder().encode(data.stdin);
    let offset = 0, outputSize = 0;
    const decoders = { stdout: new TextDecoder(), stderr: new TextDecoder() };
    const emit = (stream: 'stdout' | 'stderr', text: string) => {
      if (!text) return;
      const remaining = OUTPUT_LIMIT - outputSize;
      if (remaining > 0) send({ type: 'output', stream, text: text.slice(0, remaining) });
      outputSize += text.length;
      if (outputSize > OUTPUT_LIMIT) throw new Error('Output limit reached (64,000 characters).');
    };
    const read = fs.read.bind(fs), write = fs.write.bind(fs);
    // Bind native C stdio, not just Lua's print: io.read/write and stderr share it.
    fs.read = (stream, buffer, start, length, position) => {
      if (!('fd' in stream) || stream.fd !== 0) return read(stream, buffer, start, length, position);
      const bytes = input.subarray(offset, offset + length);
      new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength).set(bytes, start);
      offset += bytes.length;
      return bytes.length;
    };
    fs.write = (stream, buffer, start, length, position, canOwn) => {
      if (!('fd' in stream) || (stream.fd !== 1 && stream.fd !== 2)) {
        return write(stream, buffer, start, length, position, canOwn);
      }
      const target = stream.fd === 1 ? 'stdout' : 'stderr';
      emit(target, decoders[target].decode(new Uint8Array(buffer.buffer, buffer.byteOffset + start, length), { stream: true }));
      return length;
    };
    await factory.mountFile('/main.lua', data.source);
    const lua = await factory.createEngine({ injectObjects: false, enableProxy: false });
    let exitCode = 0;
    try {
      lua.doStringSync('io.stdout:setvbuf("no"); io.stderr:setvbuf("no")');
      send({ type: 'running' });
      try { lua.doFileSync('/main.lua'); }
      catch (error) {
        if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'ExitStatus'
          && 'status' in error && typeof error.status === 'number' && Number.isInteger(error.status)) {
          exitCode = error.status;
        } else {
          exitCode = 1;
          const text = errorText(error);
          emit('stderr', text + '\n');
          for (const diagnostic of diagnosticsFromStderr('lua', text)) send({ type: 'diagnostic', ...diagnostic });
        }
      }
    } finally { lua.global.close(); }
    emit('stdout', decoders.stdout.decode());
    emit('stderr', decoders.stderr.decode());
    if (outputSize > OUTPUT_LIMIT) throw new Error('Output limit reached (64,000 characters).');
    send({ type: 'done', exitCode });
  } catch (error) { send({ type: 'error', text: errorText(error) }); }
};

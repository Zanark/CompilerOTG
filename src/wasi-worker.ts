import { WASI, type WASIFS } from '@runno/wasi';
import { Tarball } from '@obsidize/tar-browserify';
import { errorText, OUTPUT_LIMIT, type RunEvent, type RunRequest } from './protocol.ts';
import { diagnosticsFromStderr } from './run-diagnostics.ts';
import { languageFor } from './languages.ts';

const send = (event: RunEvent) => postMessage(event);
let outputSize = 0;
let stderr = '';
const output = (stream: 'stdout' | 'stderr', text: string) => {
  if (stream === 'stderr') stderr += text.slice(0, Math.max(0, OUTPUT_LIMIT - stderr.length));
  const remaining = OUTPUT_LIMIT - outputSize;
  if (remaining > 0) send({ type: 'output', stream, text: text.slice(0, remaining) });
  outputSize += text.length;
  if (outputSize > OUTPUT_LIMIT) throw new Error('Output limit reached (64,000 characters).');
};

async function fetchChecked(url: string) {
  const response = await fetch(url, { credentials: 'omit' });
  if (!response.ok) throw new Error(`Runtime download failed: HTTP ${response.status}.`);
  return response;
}
async function filesystem(url: string): Promise<WASIFS> {
  const response = await fetchChecked(url);
  const unpacked = await new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const fs: WASIFS = {};
  for (const entry of Tarball.extract(new Uint8Array(unpacked))) {
    if (!entry.isFile()) continue;
    const path = '/' + entry.fileName.replace(/^\.?\//, '');
    fs[path] = {
      path, mode: 'binary', content: entry.content!,
      timestamps: { access: new Date(), change: new Date(), modification: new Date() },
    };
  }
  return fs;
}
async function execute(request: RunRequest) {
  const root = new URL('runtimes/wasi/', request.base).href;
  let source = request.source;
  let jsHost = '';
  let sourceMap: string | undefined;
  const lineOffset = 0;
  if (request.language === 'typescript') {
    send({ type: 'status', text: 'Transpiling TypeScript…' });
    const ts = await import('typescript');
    const result = ts.transpileModule(source, {
      fileName: 'main.ts',
      compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, sourceMap: true, inlineSources: true },
      reportDiagnostics: true,
    });
    const errors = result.diagnostics?.filter(item => item.category === ts.DiagnosticCategory.Error) ?? [];
    if (errors.length) {
      for (const item of errors.slice(0, 20)) {
        if (item.file && item.start !== undefined) {
          const position = item.file.getLineAndCharacterOfPosition(item.start);
          send({ type: 'diagnostic', line: position.line + 1, column: position.character + 1,
            message: ts.flattenDiagnosticMessageText(item.messageText, '\n').slice(0, 4096) });
        }
      }
      throw new Error(errors.map(item => ts.flattenDiagnosticMessageText(item.messageText, '\n')).join('\n'));
    }
    source = result.outputText;
    sourceMap = result.sourceMapText;
  }
  const js = request.language === 'javascript' || request.language === 'typescript';
  if (js) {
    jsHost = `import * as runtime from 'std';
    globalThis.prompt = globalThis.readLine = (() => {
      const lines = ${JSON.stringify(request.stdin ? request.stdin.replace(/\n$/, '').split('\n') : [])};
      let index = 0; return () => index < lines.length ? lines[index++] : null;
    })();
    // This QuickJS CLI otherwise prints uncaught exceptions but returns zero.
    // Load the untouched script separately so native stacks retain its filename.
    (function(load, report, stop) {
      console.error = console.warn = (...values) => report(values.map(String).join(" ") + "\\n");
      try { load("/main.js"); }
      catch (error) { report(String(error) + (error && error.stack ? "\\n" + String(error.stack) : "") + "\\n"); stop(1); }
    })(runtime.loadScript, text => { runtime.err.puts(text); runtime.err.flush(); }, runtime.exit);`;
  }
  const path = js ? '/main.js' : '/' + languageFor(request.language).file;
  let fs: WASIFS = {};
  let stdinOffset = 0;
  const stdinBytes = new TextEncoder().encode(request.stdin);
  async function command(binary: string | Uint8Array, args: string[], running = false, env: Record<string, string> = {}) {
    const response = typeof binary === 'string'
      ? await fetchChecked(root + binary)
      : new Response(new Uint8Array(binary), { headers: { 'Content-Type': 'application/wasm' } });
    // Instantiate before starting the execution timer: compilation/download is not user runtime.
    let cgiHeaders: string | undefined = request.language === 'php' ? '' : undefined;
    const wasi = new WASI({
      args, fs, env,
      stdout: text => {
        if (cgiHeaders !== undefined) {
          cgiHeaders += text;
          const end = cgiHeaders.indexOf('\r\n\r\n');
          if (end < 0) {
            if (cgiHeaders.length > 16_384) throw new Error('PHP response headers exceed 16,384 characters.');
            return;
          }
          if (end > 16_384) throw new Error('PHP response headers exceed 16,384 characters.');
          text = cgiHeaders.slice(end + 4);
          cgiHeaders = undefined;
        }
        output('stdout', text);
      },
      stderr: text => output('stderr', text),
    });
    const imports = wasi.getImportObject();
    const read = (fd: number, vectors: number, count: number, result: number) => {
      if (fd !== 0) return wasi.fd_read(fd, vectors, count, result);
      const view = new DataView(wasi.memory.buffer);
      let written = 0;
      for (let index = 0; index < count; index++) {
        const pointer = view.getUint32(vectors + index * 8, true);
        const length = view.getUint32(vectors + index * 8 + 4, true);
        const bytes = stdinBytes.subarray(stdinOffset, stdinOffset + length);
        new Uint8Array(wasi.memory.buffer, pointer, bytes.length).set(bytes);
        stdinOffset += bytes.length;
        written += bytes.length;
      }
      view.setUint32(result, written, true);
      return 0;
    };
    // Keep stdin byte-oriented: decoding/re-encoding each read corrupts split UTF-8.
    imports.wasi_snapshot_preview1.fd_read = read;
    imports.wasi_unstable.fd_read = read;
    const module = await WebAssembly.instantiateStreaming(response, imports);
    if (running) send({ type: 'running' });
    const result = wasi.start(module);
    fs = result.fs;
    if (request.language === 'php') {
      // This CGI build cannot dup stderr; retain native errors through its virtual log.
      const log = fs['/php-errors.log'];
      if (log) output('stderr', log.mode === 'string' ? log.content : new TextDecoder().decode(log.content));
      if (cgiHeaders !== undefined) throw new Error('PHP produced no complete CGI response.');
    }
    if (result.exitCode !== 0) {
      for (const diagnostic of diagnosticsFromStderr(request.language, stderr, lineOffset, sourceMap)) {
        send({ type: 'diagnostic', ...diagnostic });
      }
    }
    return result.exitCode;
  }
  send({ type: 'status', text: 'Loading browser compiler… First use downloads runtime assets.' });
  if (request.language === 'python') fs = await filesystem(root + 'python-3.11.3.tar.bin');
  if (request.language === 'c' || request.language === 'cpp') fs = await filesystem(root + 'clang-fs.tar.bin');
  fs[path] = { path, content: source, mode: 'string', timestamps: { access: new Date(), change: new Date(), modification: new Date() } };
  if (js) fs['/host.js'] = {
    path: '/host.js', content: jsHost, mode: 'string',
    timestamps: { access: new Date(), change: new Date(), modification: new Date() },
  };
  if (js || request.language === 'python') {
    return command(js ? 'wasmedge_quickjs.wasm' : 'python-3.11.3.wasm', [js ? 'quickjs' : 'python', js ? '/host.js' : path], true);
  }
  if (request.language === 'php') {
    return command('php-cgi-8.2.0.wasm', [
      'php', '-d', 'display_errors=0', '-d', 'html_errors=0',
      '-d', 'log_errors=1', '-d', 'error_log=/php-errors.log', path,
    ], true, { REQUEST_METHOD: 'POST', CONTENT_TYPE: 'text/plain',
      CONTENT_LENGTH: String(stdinBytes.length), REDIRECT_STATUS: '200', SCRIPT_FILENAME: path });
  }
  if (request.language === 'sql') {
    if (request.stdin) throw new Error('SQL does not consume standard input. Clear that panel and put SQL statements in the editor.');
    return command('sqlite.wasm', ['sqlite3', '-batch', '-bail', ':memory:', `.read ${path}`], true);
  }
  if (request.language !== 'c' && request.language !== 'cpp') throw new Error('No WASI provider for this language.');
  send({ type: 'status', text: 'Compiling with Clang in WebAssembly…' });
  const cpp = request.language === 'cpp';
  const compile = await command('clang.wasm', [
    'clang', '-cc1', '-triple', 'wasm32-unknown-wasi', '-emit-obj', '-isysroot', '/sys',
    ...(cpp ? ['-internal-isystem', '/sys/include/c++/v1', '-std=c++17', '-x', 'c++'] : ['-std=c17']),
    '-internal-isystem', '/sys/include', '-internal-isystem', '/sys/lib/clang/8.0.1/include',
    '-ferror-limit', '5', '-O0', '-o', '/main.o', path,
  ]);
  if (compile !== 0) return compile;
  const link = await command('wasm-ld.wasm', [
    'wasm-ld', '--no-threads', '-z', 'stack-size=1048576', '-L/sys/lib/wasm32-wasi',
    '/sys/lib/wasm32-wasi/crt1.o', '/main.o', '-lc', ...(cpp ? ['-lc++', '-lc++abi'] : []),
    '-o', '/main.wasm',
  ]);
  if (link !== 0) return link;
  const binary = fs['/main.wasm'];
  if (!binary || binary.mode !== 'binary') throw new Error('Linker produced no executable.');
  return command(binary.content, ['program'], true);
}
onmessage = async ({ data }: MessageEvent<RunRequest>) => {
  try { send({ type: 'done', exitCode: await execute(data) }); }
  catch (error) { send({ type: 'error', text: errorText(error) }); }
};

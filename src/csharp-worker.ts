import { errorText, OUTPUT_LIMIT, type DebugCommand, type RunEvent, type RunRequest } from './protocol.ts';
import { diagnosticsFromStderr } from './run-diagnostics.ts';
import { createCSharpDebug } from './csharp-debug.ts';

interface Compilation {
  success: boolean;
  peBase64?: string;
  pdbBase64?: string;
  diagnostics?: { severity: string; startLine: number; startColumn: number; message: string; id: string }[];
  error?: { message: string };
}
export interface Compiler {
  compile(source: string | { path: string; text: string }[], options?: { assemblyName?: string; emitPdb?: boolean }): Promise<Compilation>;
  addDll(name: string, bytes: Uint8Array): Promise<unknown>;
  invoke(image: string, type: string, method: string, args: string[]): Promise<{
    success: boolean; result?: unknown; error?: { message: string };
  }>;
  run(assembly: Compilation, options: { backend: 'wasm' }): Promise<{
    success: boolean; stdout: string; stderr: string; exitCode: number; error?: { message: string };
  }>;
  dispose(): void;
}
const send = (event: RunEvent) => postMessage(event);
let debug: ReturnType<typeof createCSharpDebug> | undefined;
onmessage = async ({ data }: MessageEvent<RunRequest | DebugCommand>) => {
  if ('type' in data) { debug?.command(data); return; }
  let compiler: Compiler | undefined;
  let stderr = '';
  try {
    if (data.debug) debug = createCSharpDebug(data, send);
    send({ type: 'status', text: 'Loading Roslyn and .NET WebAssembly… First use may take a minute.' });
    const url = new URL('runtimes/roslyn/src/browser.js', data.base).href;
    const { createRoslyn } = await import(/* @vite-ignore */ url) as {
      createRoslyn(options: { worker: false; baseUrl: string; onEvent: (event: { type: string; message?: string; text?: string }) => void }): Promise<Compiler>;
    };
    // .NET otherwise mistakes a worker with an existing onmessage handler for a pthread.
    Object.assign(globalThis, { dotnetSidecar: true });
    compiler = await createRoslyn({
      worker: false, baseUrl: new URL('runtimes/roslyn/dist/', data.base).href,
      onEvent: event => {
        if (event.type === 'progress' && event.message) send({ type: 'status', text: event.message });
        if ((event.type === 'stdout' || event.type === 'stderr') && event.text) {
          if (event.type === 'stderr') stderr += event.text.slice(0, Math.max(0, OUTPUT_LIMIT - stderr.length)) + '\n';
          send({ type: 'output', stream: event.type, text: event.text + '\n' });
        }
      },
    });
    send({ type: 'status', text: 'Compiling C# with Roslyn…' });
    let assembly = await compiler.compile(data.source, { assemblyName: 'UserProgram', emitPdb: true });
    for (const diagnostic of assembly.diagnostics ?? []) {
      if (diagnostic.severity.toLowerCase() === 'error') {
        send({ type: 'diagnostic', line: diagnostic.startLine, column: diagnostic.startColumn,
          message: `${diagnostic.id}: ${diagnostic.message}`.slice(0, 4096) });
      }
      send({ type: 'output', stream: 'stderr', text: `Program.cs(${diagnostic.startLine},${diagnostic.startColumn}): ${diagnostic.severity} ${diagnostic.id}: ${diagnostic.message}\n` });
    }
    if (!assembly.success || !assembly.peBase64) {
      throw new Error(assembly.error?.message ?? 'C# compilation failed. See diagnostics above.');
    }
    if (debug) {
      const sources = await debug.instrument(compiler);
      assembly = await compiler.compile(sources, { assemblyName: 'DebugProgram', emitPdb: true });
      if (!assembly.success || !assembly.peBase64) {
        const errors = assembly.diagnostics?.filter(item => item.severity.toLowerCase() === 'error') ?? [];
        throw new Error(`C# Debug cannot instrument this program. Use normal Run.\n${errors.map(item => `Line ${item.startLine}: ${item.message}`).join('\n')}`);
      }
    }
    const stdinBase64 = btoa(Array.from(new TextEncoder().encode(data.stdin), byte => String.fromCharCode(byte)).join(''));
    const harness = await compiler.compile(`
using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;
using System.Reflection.Metadata;
using System.Reflection.Metadata.Ecma335;
using System.Text;
using System.Threading.Tasks;
class CotgHost {
  static void ReportLocation(Exception error, Assembly userAssembly) {
    ${assembly.pdbBase64 ? `
    using var stream = new MemoryStream(Convert.FromBase64String("${assembly.pdbBase64}"));
    using var provider = MetadataReaderProvider.FromPortablePdbStream(stream);
    var reader = provider.GetMetadataReader();
    foreach (var frame in new StackTrace(error, true).GetFrames()) {
      var method = frame.GetMethod();
      int offset = frame.GetILOffset();
      if (method == null || method.Module.Assembly != userAssembly || offset < 0) continue;
      var handle = MetadataTokens.MethodDefinitionHandle(method.MetadataToken & 0x00ffffff);
      SequencePoint? selected = null;
      foreach (var point in reader.GetMethodDebugInformation(handle).GetSequencePoints())
        if (!point.IsHidden && point.Offset <= offset) selected = point;
      if (selected is SequencePoint location) {
        Console.Error.WriteLine("  in Program.cs:line " + location.StartLine);
        break;
      }
    }` : ''}
  }
  sealed class LimitedWriter : TextWriter {
    readonly TextWriter target; int count;
    public LimitedWriter(TextWriter target) { this.target = target; }
    public override Encoding Encoding => Encoding.UTF8;
    public override void Write(char value) {
      if (++count > ${OUTPUT_LIMIT}) throw new InvalidOperationException("Output limit reached (64,000 characters).");
      target.Write(value);
    }
  }
  static async Task<int> Main() {
    Console.SetIn(new StringReader(Encoding.UTF8.GetString(Convert.FromBase64String("${stdinBase64}"))));
    Console.SetOut(new LimitedWriter(Console.Out));
    Console.SetError(new LimitedWriter(Console.Error));
    var userAssembly = Assembly.Load(Convert.FromBase64String("${assembly.peBase64}")${assembly.pdbBase64 ? `, Convert.FromBase64String("${assembly.pdbBase64}")` : ''});
    try {
    var entry = userAssembly.EntryPoint!;
    if (entry.Name == "<Main>") {
      foreach (var method in entry.DeclaringType!.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic))
        if ((method.Name == "Main" || method.Name == "<Main>$") && typeof(Task).IsAssignableFrom(method.ReturnType)) { entry = method; break; }
    }
    object? result = entry.Invoke(null, entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() });
    if (result is Task<int> code) return await code;
    if (result is Task task) { await task; return 0; }
    return result is int value ? value : 0;
    } catch (Exception error) {
      var actual = error is TargetInvocationException && error.InnerException != null ? error.InnerException : error;
      Console.Error.WriteLine(actual);
      ReportLocation(actual, userAssembly);
      return 1;
    }
  }
}`);
    if (!harness.success) throw new Error('C# input/output host compilation failed.');
    send({ type: 'running' });
    const result = await compiler.run(harness, { backend: 'wasm' });
    if (result.stdout) send({ type: 'output', stream: 'stdout', text: result.stdout.slice(0, OUTPUT_LIMIT) });
    if (result.stderr) {
      stderr += result.stderr.slice(0, Math.max(0, OUTPUT_LIMIT - stderr.length));
      send({ type: 'output', stream: 'stderr', text: result.stderr.slice(0, OUTPUT_LIMIT) });
    }
    if (!result.success || result.exitCode !== 0) {
      for (const diagnostic of diagnosticsFromStderr('csharp', stderr)) send({ type: 'diagnostic', ...diagnostic });
    }
    if (!result.success) throw new Error(result.error?.message ?? 'C# execution failed.');
    send({ type: 'done', exitCode: result.exitCode });
  } catch (error) { send({ type: 'error', text: errorText(error) }); }
  finally { compiler?.dispose(); }
};

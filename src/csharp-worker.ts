import { errorText, OUTPUT_LIMIT, type RunEvent, type RunRequest } from './protocol.ts';

interface Compilation {
  success: boolean;
  peBase64?: string;
  diagnostics?: { severity: string; startLine: number; startColumn: number; message: string; id: string }[];
  error?: { message: string };
}
interface Compiler {
  compile(source: string, options?: { assemblyName?: string }): Promise<Compilation>;
  run(assembly: Compilation, options: { backend: 'wasm' }): Promise<{
    success: boolean; stdout: string; stderr: string; exitCode: number; error?: { message: string };
  }>;
  dispose(): void;
}
const send = (event: RunEvent) => postMessage(event);
onmessage = async ({ data }: MessageEvent<RunRequest>) => {
  let compiler: Compiler | undefined;
  try {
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
          send({ type: 'output', stream: event.type, text: event.text + '\n' });
        }
      },
    });
    send({ type: 'status', text: 'Compiling C# with Roslyn…' });
    const assembly = await compiler.compile(data.source, { assemblyName: 'UserProgram' });
    for (const diagnostic of assembly.diagnostics ?? []) {
      send({ type: 'output', stream: 'stderr', text: `Program.cs(${diagnostic.startLine + 1},${diagnostic.startColumn + 1}): ${diagnostic.severity} ${diagnostic.id}: ${diagnostic.message}\n` });
    }
    if (!assembly.success || !assembly.peBase64) {
      throw new Error(assembly.error?.message ?? 'C# compilation failed. See diagnostics above.');
    }
    const stdinBase64 = btoa(Array.from(new TextEncoder().encode(data.stdin), byte => String.fromCharCode(byte)).join(''));
    const harness = await compiler.compile(`
using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
class CotgHost {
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
    var entry = Assembly.Load(Convert.FromBase64String("${assembly.peBase64}")).EntryPoint!;
    if (entry.Name == "<Main>") {
      foreach (var method in entry.DeclaringType!.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic))
        if ((method.Name == "Main" || method.Name == "<Main>$") && typeof(Task).IsAssignableFrom(method.ReturnType)) { entry = method; break; }
    }
    object? result = entry.Invoke(null, entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() });
    if (result is Task<int> code) return await code;
    if (result is Task task) { await task; return 0; }
    return result is int value ? value : 0;
  }
}`);
    if (!harness.success) throw new Error('C# input/output host compilation failed.');
    send({ type: 'running' });
    const result = await compiler.run(harness, { backend: 'wasm' });
    if (result.stdout) send({ type: 'output', stream: 'stdout', text: result.stdout.slice(0, OUTPUT_LIMIT) });
    if (result.stderr) send({ type: 'output', stream: 'stderr', text: result.stderr.slice(0, OUTPUT_LIMIT) });
    if (!result.success) throw new Error(result.error?.message ?? 'C# execution failed.');
    send({ type: 'done', exitCode: result.exitCode });
  } catch (error) { send({ type: 'error', text: errorText(error) }); }
  finally { compiler?.dispose(); }
};

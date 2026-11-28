import Interpreter, { type Scope, type Value } from 'js-interpreter';
import ts from 'typescript';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
import { OUTPUT_LIMIT, type DebugSnapshot } from './protocol.ts';

const statements = new Set([
  'VariableDeclaration', 'ExpressionStatement', 'IfStatement', 'ForStatement',
  'ForInStatement', 'WhileStatement', 'DoWhileStatement', 'ReturnStatement',
  'ThrowStatement', 'SwitchStatement', 'TryStatement', 'DebuggerStatement',
]);

function display(value: Value, depth = 0): string {
  if (typeof value === 'string') return JSON.stringify(value.slice(0, 200)) + (value.length > 200 ? '…' : '');
  if (value === null || typeof value !== 'object') return String(value);
  if (value.class === 'Function') return '[Function]';
  if (depth >= 2) return `[${value.class ?? 'Object'}]`;
  const keys = Object.keys(value.properties);
  const fields = keys.slice(0, 12).map(key =>
    `${key}: ${value.getter?.[key] ? '[Getter]' : display(value.properties[key], depth + 1)}`);
  return `{ ${fields.join(', ')}${keys.length > 12 ? ', …' : ''} }`.slice(0, 600);
}

export class DebugMachine {
  private readonly interpreter: Interpreter;
  private readonly map: TraceMap;
  private readonly offsets: number[];
  private readonly names = new Set<string>();
  private readonly visited = new WeakSet<object>();
  private readonly breakpoints: Set<number>;
  private lastLocation = { line: 1, column: 1 };
  constructor(source: string, language: 'javascript' | 'typescript', stdin: string,
    breakpoints: number[], output: (text: string, stream: 'stdout' | 'stderr') => void) {
    this.breakpoints = new Set(breakpoints);
    const file = ts.createSourceFile(`main.${language === 'typescript' ? 'ts' : 'js'}`, source, ts.ScriptTarget.Latest, true);
    const binding = (name: ts.BindingName) => {
      if (ts.isIdentifier(name)) this.names.add(name.text);
      else for (const part of name.elements) if (ts.isBindingElement(part)) binding(part.name);
    };
    const inspect = (node: ts.Node) => {
      if (ts.isAwaitExpression(node) || ts.isYieldExpression(node)
        || ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isExportAssignment(node)
        || node.kind === ts.SyntaxKind.AsyncKeyword || node.kind === ts.SyntaxKind.ExportKeyword
        || ('asteriskToken' in node && node.asteriskToken)
        || ((ts.isCallExpression(node) || ts.isNewExpression(node))
          && (node.expression.kind === ts.SyntaxKind.ImportKeyword
            || (ts.isIdentifier(node.expression) && ['eval', 'Function', 'setTimeout', 'setInterval'].includes(node.expression.text))))) {
        throw new Error('Debug supports synchronous ES5-compatible programs, not async, generators, modules, eval or timers. Use normal Run for supported modern programs.');
      }
      if (ts.isVariableDeclaration(node) || ts.isParameter(node)) binding(node.name);
      if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && node.name) this.names.add(node.name.text);
      ts.forEachChild(node, inspect);
    };
    inspect(file);
    const compiled = ts.transpileModule(source, {
      fileName: file.fileName, reportDiagnostics: true,
      compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.ES2015, sourceMap: true, inlineSources: true },
    });
    const errors = compiled.diagnostics?.filter(item => item.category === ts.DiagnosticCategory.Error);
    if (errors?.length) throw new Error(ts.flattenDiagnosticMessageText(errors[0].messageText, '\n'));
    if (!compiled.sourceMapText) throw new Error('Debug source map was not generated.');
    this.map = new TraceMap(compiled.sourceMapText);
    this.offsets = [0];
    for (let i = 0; i < compiled.outputText.length; i++) if (compiled.outputText[i] === '\n') this.offsets.push(i + 1);
    const executable = new Set<number>();
    const generated = ts.createSourceFile('generated.js', compiled.outputText, ts.ScriptTarget.ES5, true);
    const collect = (node: ts.Node) => {
      if (ts.isVariableStatement(node) || ts.isVariableDeclaration(node) || ts.isExpressionStatement(node)
        || ts.isIfStatement(node) || ts.isForStatement(node) || ts.isForInStatement(node)
        || ts.isWhileStatement(node) || ts.isDoStatement(node) || ts.isReturnStatement(node)
        || ts.isThrowStatement(node) || ts.isSwitchStatement(node) || ts.isTryStatement(node)
        || ts.isDebuggerStatement(node)) {
        const location = this.location(node.getStart(generated));
        if (location) executable.add(location.line);
      }
      ts.forEachChild(node, collect);
    };
    collect(generated);
    const unbound = breakpoints.filter(line => !executable.has(line));
    if (unbound.length) throw new Error(`No executable debug statement on line(s) ${unbound.join(', ')}. Move the breakpoint onto a statement.`);
    let inputOffset = 0;
    let size = 0;
    const readLine = () => {
      if (inputOffset >= stdin.length) return null;
      const end = stdin.indexOf('\n', inputOffset);
      const line = stdin.slice(inputOffset, end < 0 ? stdin.length : end).replace(/\r$/, '');
      inputOffset = end < 0 ? stdin.length : end + 1;
      return line;
    };
    this.interpreter = new Interpreter(compiled.outputText, (vm, global) => {
      const console = vm.nativeToPseudo({});
      for (const stream of ['log', 'error'] as const) {
        vm.setProperty(console, stream, vm.createNativeFunction((...values) => {
          const text = values.map(value => typeof value === 'string' ? value : display(value)).join(' ') + '\n';
          if (size + text.length > OUTPUT_LIMIT) throw new Error('Output limit reached (64,000 characters).');
          size += text.length;
          output(text, stream === 'error' ? 'stderr' : 'stdout');
          return undefined;
        }));
      }
      vm.setProperty(global, 'console', console);
      vm.setProperty(global, 'prompt', vm.createNativeFunction(readLine));
      vm.setProperty(global, 'readLine', vm.createNativeFunction(readLine));
    });
  }
  private location(start: number | undefined) {
    if (start === undefined || !Number.isInteger(start)) return undefined;
    let low = 0, high = this.offsets.length;
    while (low + 1 < high) {
      const mid = (low + high) >>> 1;
      if (this.offsets[mid] <= start) low = mid;
      else high = mid;
    }
    const position = originalPositionFor(this.map, { line: low + 1, column: start - this.offsets[low] });
    return position.line === null ? undefined : { line: position.line, column: (position.column ?? 0) + 1 };
  }
  snapshot(): DebugSnapshot {
    const state = this.interpreter.getStateStack().at(-1);
    const location = state?.node.loc?.source === 'code' ? this.location(state.node.start) : undefined;
    if (location) this.lastLocation = location;
    const variables: DebugSnapshot['variables'] = [];
    const seen = new Set<string>();
    let scope: Scope | undefined = state?.scope;
    while (scope && variables.length < 80) {
      for (const name of Object.keys(scope.object.properties)) {
        if (!this.names.has(name) || seen.has(name) || variables.length >= 80) continue;
        seen.add(name);
        variables.push({ name, value: scope.object.getter?.[name] ? '[Getter]' : display(scope.object.properties[name]) });
      }
      scope = scope.parentScope;
    }
    return { ...this.lastLocation, variables };
  }
  advance(mode: 'continue' | 'step', operations = 1000): 'yield' | 'done' | DebugSnapshot {
    for (let i = 0; i < operations; i++) {
      const state = this.interpreter.getStateStack().at(-1);
      if (state && statements.has(state.node.type) && !this.visited.has(state)) {
        this.visited.add(state);
        const location = state.node.loc?.source === 'code' ? this.location(state.node.start) : undefined;
        if (location && (mode === 'step' || this.breakpoints.has(location.line) || state.node.type === 'DebuggerStatement')) {
          return this.snapshot();
        }
      }
      if (!this.interpreter.step()) return 'done';
    }
    return 'yield';
  }
}

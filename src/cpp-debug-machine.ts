import type { DebugSnapshot } from './protocol.ts';

export interface CppNode {
  type: string;
  sLine: number;
  sColumn: number;
  sOffset: number;
}
interface Interpreter {
  visit(interpreter: Interpreter, node: CppNode, context?: unknown): Generator<unknown, unknown, unknown>;
}
export interface CppSession {
  ast: unknown;
  rt: {
    interp: Interpreter;
    scope: { $name: string; variables: Record<string, unknown> }[];
  };
  next(): false | { v: number };
  variable(): { name: string; type?: string; value?: string }[];
}
export interface CppEngine {
  run(source: string, stdin: string, options: { debug: true; stdio: { write(text: string): void } }): CppSession;
}
const statements = new Set([
  'Declaration', 'ExpressionStatement', 'SelectionStatement_if', 'SelectionStatement_switch',
  'IterationStatement_while', 'IterationStatement_do', 'IterationStatement_for',
  'JumpStatement_continue', 'JumpStatement_break', 'JumpStatement_return',
]);
const maskSource = (source: string) => source.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
  text => text.replace(/[^\r\n]/g, ' '));

// JSCPP exposes iostream names globally and accepts () but not (void).
// Apply only these equivalent spellings, outside literals/comments, without moving coordinates.
export function normalizeCppSource(source: string): string {
  const mask = maskSource(source);
  const edits: [number, number][] = [...mask.matchAll(/\b[A-Za-z_]\w*\s*\(\s*(void)\s*\)(?=\s*[{;])/g)]
    .map(match => [match.index + match[0].indexOf('void'), 4]);
  for (const match of mask.matchAll(/\bstd\s*::\s*(?=cout\b|cin\b|endl\b)/g)) edits.push([match.index, match[0].length]);
  let result = source;
  for (const [index, length] of edits.sort((a, b) => b[0] - a[0])) {
    const replacement = result.slice(index, index + length).split('')
      .map((character, offset) => /\S/.test(mask[index + offset]) ? ' ' : character).join('');
    result = result.slice(0, index) + replacement + result.slice(index + length);
  }
  return result;
}
function isNode(value: unknown): value is CppNode {
  return !!value && typeof value === 'object' && 'type' in value && typeof value.type === 'string'
    && 'sLine' in value && Number.isInteger(value.sLine) && 'sColumn' in value && Number.isInteger(value.sColumn);
}
export class CppDebugMachine {
  readonly session: CppSession;
  point: CppNode | undefined;
  private readonly breakpoints: Set<number>;
  private skip = false;
  constructor(engine: CppEngine, source: string, stdin: string, breakpoints: number[], write: (text: string) => void) {
    this.breakpoints = new Set(breakpoints);
    if (/^\s*#\s*(?!include\b)\w+/m.test(maskSource(source))) {
      throw new Error('Debug supports #include but not user preprocessor directives. Use normal Run for macros and conditional compilation.');
    }
    this.session = engine.run(normalizeCppSource(source), stdin, { debug: true, stdio: { write } });
    const executable = new Set<number>();
    const walk = (value: unknown, inFunction = false) => {
      if (!value || typeof value !== 'object') return;
      const inside = inFunction || isNode(value) && value.type === 'FunctionDefinition';
      if (inside && isNode(value) && statements.has(value.type)) executable.add(value.sLine);
      for (const child of Object.values(value)) walk(child, inside);
    };
    walk(this.session.ast);
    const unbound = breakpoints.filter(line => !executable.has(line));
    if (unbound.length) throw new Error(`No executable debug statement on line(s) ${unbound.join(', ')}. Move the breakpoint onto a statement.`);
    const machine = this;
    const interpreter = this.session.rt.interp;
    const original = interpreter.visit;
    const frames: CppNode[] = [];
    interpreter.visit = function* (runtime, node, context) {
      frames.push(node);
      try {
        const loop = node.type === 'CompoundStatement' && [...frames].reverse().find(frame => frame.type.startsWith('IterationStatement_'));
        if (statements.has(node.type) || loop) {
          machine.point = loop || node;
          yield undefined;
          machine.point = undefined;
        }
        return yield* original.call(this, runtime, node, context);
      } finally { frames.pop(); }
    };
  }
  snapshot(node: CppNode): DebugSnapshot {
    const scopes = this.session.rt.scope;
    const frame = scopes.map(scope => scope.$name.startsWith('function ')).lastIndexOf(true);
    const visible = new Set([scopes[0], ...scopes.slice(Math.max(1, frame))]
      .filter(Boolean).flatMap(scope => Object.keys(scope.variables)));
    return {
      line: node.sLine, column: Math.max(1, node.sColumn),
      variables: this.session.variable().filter(item => visible.has(item.name) && typeof item.value === 'string')
        .slice(0, 80).map(item => ({ name: item.name, value: item.value!.slice(0, 600) })),
    };
  }
  advance(mode: 'continue' | 'step', operations = 1000):
    { type: 'yield' } | { type: 'paused'; snapshot: DebugSnapshot } | { type: 'done'; exitCode: number } {
    for (let i = 0; i < operations; i++) {
      if (this.point && !this.skip && (mode === 'step' || this.breakpoints.has(this.point.sLine))) {
        this.skip = true;
        return { type: 'paused', snapshot: this.snapshot(this.point) };
      }
      this.skip = false;
      const result = this.session.next();
      if (result !== false) return { type: 'done', exitCode: result.v };
    }
    return { type: 'yield' };
  }
}

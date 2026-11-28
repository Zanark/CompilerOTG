import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { CppDebugMachine, normalizeCppSource, type CppEngine } from '../src/cpp-debug-machine.ts';

const sandbox = { window: { document: {}, JSCPP: undefined as CppEngine | undefined }, onmessage: null, console, setTimeout, clearTimeout };
const context = vm.createContext(sandbox);
Reflect.set(context, 'self', context);
vm.runInContext(readFileSync(new URL('../public/runtimes/jscpp/JSCPP.debug.js', import.meta.url), 'utf8'), context);
const engine = sandbox.window.JSCPP!;

test('C compatibility normalization preserves positions and leaves literals/comments untouched', () => {
  const source = 'int f(void) { /* (void) */ puts("(void)"); // (void)\n return 0;\n}';
  const result = normalizeCppSource(source);
  assert.equal(result, 'int f(    ) { /* (void) */ puts("(void)"); // (void)\n return 0;\n}');
  assert.equal(result.length, source.length);
  assert.equal(normalizeCppSource('std::cout << "std::cout" << std::endl;'), '     cout << "std::cout" <<      endl;');
  assert.equal(normalizeCppSource('int f(void) { (void)f(); return 0; }'), 'int f(    ) { (void)f(); return 0; }');
  assert.equal(normalizeCppSource('std/* keep */::cout;'), '   /* keep */  cout;');
});
test('real C input, nested function frame, step, output and exit retain execution state', () => {
  let output = '';
  const machine = new CppDebugMachine(engine,
    '#include <stdio.h>\nint twice(int x) {\n int y=x*2;\n return y;\n}\nint main(void) {\n int n;\n scanf("%d", &n);\n n=twice(n);\n printf("%d\\n", n);\n return 7;\n}', '3\n', [3], text => output += text);
  const first = machine.advance('continue');
  assert.equal(first.type, 'paused');
  if (first.type !== 'paused') return;
  assert.equal(first.snapshot.line, 3);
  assert.deepEqual(Array.from(first.snapshot.variables), [{ name: 'x', value: '3' }]);
  const next = machine.advance('step');
  assert.equal(next.type, 'paused');
  if (next.type !== 'paused') return;
  assert.equal(next.snapshot.line, 4);
  assert.ok(next.snapshot.variables.some(item => item.name === 'y' && item.value === '6'));
  assert.deepEqual(machine.advance('continue'), { type: 'done', exitCode: 7 });
  assert.equal(output, '6\n');
});
test('C++ loops, pointers and shadowed locals expose the active lexical frame', () => {
  let output = '';
  const machine = new CppDebugMachine(engine,
    '#include <iostream>\nint main() {\n int values[3]={1,2,3};\n int total=0;\n for(int i=0;i<3;i++) {\n  total+=values[i];\n }\n int *p=&total;\n { int total=9;\n  std::cout << total << std::endl;\n }\n std::cout << *p << std::endl;\n return 0;\n}', '', [10], text => output += text);
  const paused = machine.advance('continue', 5000);
  assert.equal(paused.type, 'paused');
  if (paused.type === 'paused') assert.ok(paused.snapshot.variables.some(item => item.name === 'total' && item.value === '9'));
  assert.deepEqual(machine.advance('continue', 5000), { type: 'done', exitCode: 0 });
  assert.equal(output, '9\n6\n');
});
test('an empty infinite for loop yields for Pause, including after a chunk boundary', () => {
  const machine = new CppDebugMachine(engine, 'int main() {\n for(;;) {}\n}', '', [], () => {});
  assert.equal(machine.advance('continue', 15).type, 'yield');
  assert.equal(machine.advance('step').type, 'paused');
});
test('non-executable breakpoints and unsupported libraries fail explicitly', () => {
  assert.throws(() => new CppDebugMachine(engine, 'int main() {\n // comment\n return 0;\n}', '', [2], () => {}), /No executable/);
  assert.throws(() => new CppDebugMachine(engine, '#include <vector>\nint main(){return 0;}', '', [], () => {}), /vector/);
  assert.throws(() => new CppDebugMachine(engine, '#define N 3\nint main(){return N;}', '', [], () => {}), /preprocessor/);
});

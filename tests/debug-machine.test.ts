import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DebugMachine } from '../src/debug-machine.ts';
import type { DebugSnapshot } from '../src/protocol.ts';

function advance(machine: DebugMachine, mode: 'step' | 'continue' = 'continue') {
  for (let i = 0; i < 10_000; i++) {
    const result = machine.advance(mode);
    if (result !== 'yield') return result;
  }
  throw new Error('Test program did not reach a boundary.');
}
function snapshot(value: ReturnType<typeof advance>): DebugSnapshot {
  assert.notEqual(typeof value, 'string');
  return value as DebugSnapshot;
}
test('real breakpoints stop before execution; stepping updates local variables and output', () => {
  let output = '';
  const machine = new DebugMachine('var total = 2;\nfunction add(n) {\n  var local = n + 3;\n  return local;\n}\ntotal = add(total);\nconsole.log(total);', 'javascript', '', [3], text => output += text);
  const first = snapshot(advance(machine));
  assert.equal(first.line, 3);
  assert.equal(first.variables.find(item => item.name === 'n')?.value, '2');
  assert.equal(first.variables.find(item => item.name === 'local')?.value, 'undefined');
  assert.equal(output, '');
  const next = snapshot(advance(machine, 'step'));
  assert.equal(next.line, 4);
  assert.equal(next.variables.find(item => item.name === 'local')?.value, '5');
  assert.equal(advance(machine), 'done');
  assert.equal(output, '5\n');
});
test('TypeScript maps original source lines and loop breakpoints are revisited', () => {
  const machine = new DebugMachine('interface Counter { n: number }\nconst value: Counter = { n: 0 };\nfor (let i = 0; i < 2; i++) {\n  value.n += 1;\n}\nconsole.log(value.n);', 'typescript', '', [4], () => {});
  const first = snapshot(advance(machine));
  assert.equal(first.line, 4);
  assert.match(first.variables.find(item => item.name === 'value')?.value ?? '', /n: 0/);
  const second = snapshot(advance(machine));
  assert.equal(second.line, 4);
  assert.match(second.variables.find(item => item.name === 'value')?.value ?? '', /n: 1/);
  assert.equal(advance(machine), 'done');
});
test('input, unsafe evaluation rejection, syntax diagnostics and bounded output', () => {
  let output = '';
  const machine = new DebugMachine('console.log(prompt(), readLine());', 'javascript', 'first\nsecond\n', [], text => output += text);
  assert.equal(advance(machine), 'done');
  assert.equal(output, 'first second\n');
  for (const source of ['await Promise.resolve();', 'eval("1");', 'function* values() {}', 'import x from "x";']) {
    assert.throws(() => new DebugMachine(source, 'typescript', '', [], () => {}), /synchronous/);
  }
  assert.throws(() => new DebugMachine('var = ;', 'javascript', '', [], () => {}));
  const noisy = new DebugMachine('while (true) console.log("1234567890");', 'javascript', '', [], () => {});
  assert.throws(() => advance(noisy), /Output limit/);
});
test('polyfill internals do not create fake source locations; unbound breakpoints are explicit', () => {
  let output = '';
  const machine = new DebugMachine('var values = [1, 2].map(function(n) {\n  return n + 1;\n});\nconsole.log(values.join(","));', 'javascript', '', [2], text => output += text);
  assert.equal(snapshot(advance(machine)).line, 2);
  assert.equal(snapshot(advance(machine)).line, 2);
  assert.equal(advance(machine), 'done');
  assert.equal(output, '2,3\n');
  assert.throws(() => new DebugMachine('// only a comment\nconsole.log(1);', 'javascript', '', [1], () => {}), /No executable/);
});

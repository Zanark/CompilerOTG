import { test } from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import { diagnosticsFromStderr } from '../src/run-diagnostics.ts';
import { isRunEvent } from '../src/protocol.ts';

test('only actual file locations are parsed; Python uses the final user frame', () => {
  assert.deepEqual(diagnosticsFromStderr('c', '/main.c:3:8: error: expected expression\n'), [
    { line: 3, column: 8, message: 'expected expression' },
  ]);
  assert.deepEqual(diagnosticsFromStderr('cpp', '/main.cpp:2:1: warning: unused\n'), []);
  assert.deepEqual(diagnosticsFromStderr('python', 'File "/main.py", line 7, in <module>\nFile "/main.py", line 3, in call\nZeroDivisionError: division by zero'), [
    { line: 3, column: 1, message: 'ZeroDivisionError: division by zero' },
  ]);
  for (const language of ['javascript', 'python', 'c', 'csharp'] as const) {
    assert.deepEqual(diagnosticsFromStderr(language, 'Runtime download failed: HTTP 404. line 12'), []);
  }
  assert.deepEqual(diagnosticsFromStderr('php', 'PHP Warning: native warning in /main.php on line 1'), []);
});
test('QuickJS wrapper and generated TypeScript locations map to the original source', () => {
  assert.equal(diagnosticsFromStderr('javascript', 'Error: broken\n at /main.js:7', 4)[0].line, 3);
  assert.deepEqual(diagnosticsFromStderr('javascript', 'Error in host\n at /main.js:2', 4), []);
  const compiled = ts.transpileModule('interface T { n: number }\nconst value: T = { n: 1 };\nthrow new Error("broken");', {
    fileName: 'main.ts',
    compilerOptions: { sourceMap: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  });
  const generated = compiled.outputText.split('\n').findIndex(line => line.includes('throw new')) + 1;
  assert.equal(diagnosticsFromStderr('typescript', `Error: broken\n at /main.js:${generated + 4}`, 4, compiled.sourceMapText)[0].line, 3);
});
test('diagnostic messages and wire coordinates are validated', () => {
  const valid = { type: 'diagnostic', line: 2, column: 1, message: 'error' };
  assert.equal(isRunEvent(valid), true);
  for (const invalid of [{ line: 0 }, { column: 0 }, { line: 2.5 }, { message: 'x'.repeat(4097) }]) {
    assert.equal(isRunEvent({ ...valid, ...invalid }), false);
  }
});
test('new runtime diagnostics require their native user-source locations', () => {
  for (const [language, error] of [
    ['php', 'PHP Fatal error: Uncaught Exception: failure in /main.php:2\nStack trace:\n#0 {main}'],
    ['php', 'PHP Parse error: unexpected token in /main.php on line 2'],
    ['lua', '/main.lua:2: lua failure'],
    ['sql', 'Error: near line 2: no such table: missing_table'],
  ] as const) {
    assert.equal(diagnosticsFromStderr(language, error)[0].line, 2);
    assert.deepEqual(diagnosticsFromStderr(language, 'Runtime download failed: HTTP 404. line 12'), []);
  }
});

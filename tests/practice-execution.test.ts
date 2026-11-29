import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparePracticeOutput, parsePracticeCases, parsePracticeInputs, summarizePracticeSamples, type PracticeSample } from '../src/practice-execution.ts';

test('case validation preserves exact input/output, permits empty strings and rejects ambiguous or oversized requests', () => {
  assert.deepEqual(parsePracticeCases('[{"stdin":"\\n","expected":""}]'), [{ name: 'Case 1', stdin: '\n', expected: '' }]);
  for (const invalid of ['[]', '{}', '[{"stdin":""}]', JSON.stringify(Array(9).fill({ stdin: '', expected: '' })),
    JSON.stringify([{ name: ' ', stdin: '', expected: '' }]), JSON.stringify([{ stdin: 'a'.repeat(64_001), expected: '' }])]) {
    assert.throws(() => parsePracticeCases(invalid));
  }
});

test('differential inputs require no fabricated expected output and bound doubled execution batches', () => {
  assert.deepEqual(parsePracticeInputs('[{"stdin":"21\\n"},{"name":"Empty","stdin":""}]'), [
    { name: 'Case 1', stdin: '21\n' }, { name: 'Empty', stdin: '' },
  ]);
  for (const invalid of ['[]', '{}', '[{}]', '[[]]', JSON.stringify(Array(5).fill({ stdin: '' })),
    JSON.stringify([{ name: '', stdin: '' }]), JSON.stringify([{ stdin: 'a'.repeat(64001) }])]) {
    assert.throws(() => parsePracticeInputs(invalid));
  }
});

test('output comparison never trims leading/interior whitespace and normalization is explicit', () => {
  assert.equal(comparePracticeOutput('42\n', '42', 'exact'), false);
  assert.equal(comparePracticeOutput('a\r\nb \n', 'a\nb', 'final-whitespace'), true);
  assert.equal(comparePracticeOutput(' a\nb', 'a\nb', 'final-whitespace'), false);
  assert.equal(comparePracticeOutput('a \nb', 'a\nb', 'final-whitespace'), false);
});

test('benchmarks summarize real successful samples without sorting caller data or hiding failed/incomplete runs', () => {
  const sample = (n: number): PracticeSample => ({ stdout: 'ok', stderr: '', exitCode: 0, startupMs: n, activeMs: n * 2, totalMs: n * 3 });
  const samples = [sample(3), sample(1), sample(4), sample(2)];
  assert.deepEqual(summarizePracticeSamples(samples).activeMs, { min: 2, median: 5, max: 8 });
  assert.deepEqual(samples.map(item => item.startupMs), [3, 1, 4, 2]);
  for (const invalid of [[], [{ ...sample(1), error: 'failure' }], [{ ...sample(1), exitCode: 1 }],
    [{ ...sample(1), activeMs: undefined }], [{ ...sample(1), totalMs: NaN }]]) {
    assert.throws(() => summarizePracticeSamples(invalid));
  }
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { combinatorics, complexityBudget, integerBits } from '../src/math-tools.ts';

test('fixed-width bits preserve 64-bit precision, sign extension and deliberate overflow', () => {
  const wide = integerBits('0xffffffffffffffff', '1', 64, 64);
  assert.equal(wide.a.unsigned, '18446744073709551615');
  assert.equal(wide.a.signed, '-1');
  assert.equal(wide.a.setBits, 64);
  assert.equal(wide.sum.unsigned, '0');
  assert.equal(wide.logicalRightShift.unsigned, '0');
  assert.equal(wide.arithmeticRightShift.signed, '-1');
  const narrow = integerBits('-0x81', '0b11110000', 8, 1);
  assert.equal(narrow.a.hex, '0x7f');
  assert.equal(narrow.and.hex, '0x70');
  assert.equal(narrow.xor.hex, '0x8f');
  assert.equal(narrow.leftShift.signed, '-2');
  assert.equal(integerBits('-128', '1', 8, 1).arithmeticRightShift.signed, '-64');
  for (const text of ['1.5', '1e10', '0x', '1_000', '9'.repeat(81)]) assert.throws(() => integerBits(text, '0', 64, 1), /exact/);
  assert.throws(() => integerBits('1', '0', 24, 1), /width/);
  assert.throws(() => integerBits('1', '0', 8, 9), /Shift/);
});

test('combinatorics retains large known answers and handles composite moduli and empty choices', () => {
  assert.equal(combinatorics('choose', 100, 50, '').exact, '100891344545564193334812497256');
  assert.equal(combinatorics('choose', 20, 10, '6').remainder, '4');
  assert.equal(combinatorics('permute', 10, 3, '').exact, '720');
  assert.equal(combinatorics('factorial', 30, 0, '').exact, '265252859812191058636308480000000');
  assert.equal(combinatorics('catalan', 10, 0, '').exact, '16796');
  for (const kind of ['choose', 'permute', 'factorial', 'catalan']) assert.equal(combinatorics(kind, 0, 0, '1').exact, '1');
  assert.throws(() => combinatorics('choose', 3, 4, ''), /k/);
  assert.throws(() => combinatorics('factorial', 2001, 0, ''), /2[,.]?000|2000/);
  assert.throws(() => combinatorics('catalan', 1001, 0, ''), /1000/);
  assert.throws(() => combinatorics('choose', 3, 1, '0'), /positive/);
});

test('budget search reports exact thresholds, explicit caps and bounded extreme growth', () => {
  const plan = complexityBudget(1000, '1000000', 8);
  assert.equal(plan.arrayPayloadBytes, '8000');
  assert.deepEqual(plan.growth.map(row => row.largestPositiveInputWithinSearch), [1000000, 62500, 1000, 100, 19, 9]);
  assert.equal(plan.growth[1].operations, '10000');
  assert.equal(plan.growth[2].fitsBudget, true);
  assert.equal(plan.growth[3].operations, '>1000000');
  const extreme = complexityBudget(1_000_000_000, '1000000000000000000000000000000', 1_000_000);
  assert.equal(extreme.growth[2].searchCeilingReached, true);
  assert.equal(extreme.growth[4].fitsBudget, false);
  assert.equal(extreme.growth[5].fitsBudget, false);
  assert.equal(complexityBudget(1, '1', 1).growth[4].largestPositiveInputWithinSearch, 0);
  assert.throws(() => complexityBudget(0, '100', 8), /Input size/);
  assert.throws(() => complexityBudget(1, '0', 8), /budget/);
});

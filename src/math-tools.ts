import { integer } from './practice-models.ts';

function exactInteger(text: string, label: string): bigint {
  const token = text.trim();
  if (text.length > 80 || !/^[+-]?(?:0[xX][0-9a-fA-F]+|0[bB][01]+|[0-9]+)$/.test(token)) {
    throw new Error(`${label} needs an exact decimal, 0x hexadecimal or 0b binary integer, at most 80 characters.`);
  }
  const negative = token.startsWith('-'), unsigned = token.replace(/^[+-]/, '');
  return (negative ? -1n : 1n) * BigInt(unsigned);
}

export function integerBits(aText: string, bText: string, width: number, shift: number) {
  if (![8, 16, 32, 64].includes(width)) throw new Error('Choose an 8, 16, 32 or 64-bit width.');
  integer(shift, 'Shift', 0, width);
  const a = exactInteger(aText, 'A'), b = exactInteger(bText, 'B'), amount = BigInt(shift);
  const unsigned = BigInt.asUintN(width, a), other = BigInt.asUintN(width, b);
  function representation(value: bigint) {
    const bits = BigInt.asUintN(width, value), binary = bits.toString(2).padStart(width, '0');
    return {
      unsigned: bits.toString(), signed: BigInt.asIntN(width, bits).toString(),
      hex: `0x${bits.toString(16).padStart(width / 4, '0')}`, binary,
      setBits: [...binary].filter(bit => bit === '1').length,
    };
  }
  return {
    model: `All operations wrap modulo 2^${width}; signed means two's complement. Shifts use the wrapped A.`,
    originalA: a.toString(), originalB: b.toString(), width, shift,
    a: representation(a), b: representation(b), mask: representation(-1n),
    and: representation(unsigned & other), or: representation(unsigned | other),
    xor: representation(unsigned ^ other), notA: representation(~unsigned),
    leftShift: representation(unsigned << amount), logicalRightShift: representation(unsigned >> amount),
    arithmeticRightShift: representation(BigInt.asIntN(width, unsigned) >> amount),
    sum: representation(unsigned + other), difference: representation(unsigned - other),
  };
}

function choose(n: number, k: number): bigint {
  let answer = 1n;
  for (let i = 1, count = Math.min(k, n - k); i <= count; i++) answer = answer * BigInt(n - i + 1) / BigInt(i);
  return answer;
}

export function combinatorics(kind: string, n: number, k: number, modulusText: string) {
  if (!['choose', 'permute', 'factorial', 'catalan'].includes(kind)) throw new Error('Choose a supported counting operation.');
  integer(n, 'n', 0, kind === 'catalan' ? 1000 : 2000);
  if (kind === 'choose' || kind === 'permute') integer(k, 'k', 0, n);
  const modulus = modulusText.trim() ? exactInteger(modulusText, 'Modulus') : undefined;
  if (modulus !== undefined && modulus <= 0n) throw new Error('Modulus must be positive.');
  let answer = 1n;
  if (kind === 'choose') answer = choose(n, k);
  else if (kind === 'catalan') answer = choose(n * 2, n) / BigInt(n + 1);
  else for (let i = kind === 'factorial' ? 1 : n - k + 1; i <= n; i++) answer *= BigInt(i);
  return {
    operation: kind, n, ...(['choose', 'permute'].includes(kind) ? { k } : {}),
    exact: answer.toString(),
    ...(modulus === undefined ? {} : { modulus: modulus.toString(), remainder: (answer % modulus).toString() }),
  };
}

export function complexityBudget(n: number, budgetText: string, elementBytes: number) {
  integer(n, 'Input size', 1, 1_000_000_000);
  integer(elementBytes, 'Bytes per element', 1, 1_000_000);
  const budget = exactInteger(budgetText, 'Operation budget');
  if (budget < 1n || budget > 10n ** 30n) throw new Error('Operation budget must be from 1 to 10^30.');
  const cap = budget + 1n, bounded = (value: bigint) => value > budget ? cap : value;
  const growth: [string, (value: bigint) => bigint][] = [
    ['n', value => bounded(value)],
    ['n * max(1, ceil(log2(n)))', value => bounded(value * BigInt(Math.max(1, (value - 1n).toString(2).length)))],
    ['n^2', value => bounded(value * value)],
    ['n^3', value => bounded(value * value * value)],
    ['2^n', value => {
      let result = 1n, base = 2n;
      while (value > 0n && result <= budget) {
        if (value & 1n) result = bounded(result * base);
        value >>= 1n;
        if (value) base = bounded(base * base);
      }
      return result;
    }],
    ['n!', value => {
      let result = 1n;
      for (let factor = 2n; factor <= value && result <= budget; factor++) result = bounded(result * factor);
      return result;
    }],
  ];
  return {
    model: 'Mathematical counts with coefficient 1, not source analysis or seconds. n-log uses a stated integer upper model. Array payload excludes runtime/container overhead.',
    n, operationBudget: budget.toString(), arrayPayloadBytes: (BigInt(n) * BigInt(elementBytes)).toString(),
    maximumSearchInput: 1_000_000_000,
    growth: growth.map(([expression, cost]) => {
      const current = cost(BigInt(n));
      let low = 0, high = 1_000_000_000;
      while (low < high) {
        const middle = Math.floor((low + high + 1) / 2);
        if (cost(BigInt(middle)) <= budget) low = middle;
        else high = middle - 1;
      }
      return {
        expression, operations: current > budget ? `>${budget}` : current.toString(),
        fitsBudget: current <= budget, largestPositiveInputWithinSearch: low,
        searchCeilingReached: low === 1_000_000_000,
      };
    }),
  };
}

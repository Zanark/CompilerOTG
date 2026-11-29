import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exploreJsonl, semverCheck, cidrView } from '../src/developer-data.ts';

test('JSONL preserves original lines and own keys, filters literally and sorts timestamps stably with errors explicit', () => {
  const lines = '{"timestamp":"2024-01-01T00:00:00Z","level":"info","message":"[literal]","__proto__":"own"}\n\n{"timestamp":"bad","level":"error"}\n{"timestamp":"2024-01-01T00:00:00Z","level":"info"}';
  const result = exploreJsonl(lines, '', '', 'newest');
  assert.equal(result.total, 3); assert.deepEqual(result.records.map(record => record.line), [1, 4, 3]);
  assert.equal(result.records[0].data.__proto__, 'own');
  assert.deepEqual(result.invalidOrMissingTimestamps.map(record => record.line), [3]);
  assert.equal(exploreJsonl(lines, '[literal]', 'info', 'input').matched, 1);
  assert.throws(() => exploreJsonl('{}\nmalformed', '', '', 'input'), /Line 2/);
  assert.throws(() => exploreJsonl('{}\r'.repeat(201), '', '', 'input'), /200 lines/);
});
test('SemVer exact precedence handles prerelease ordering, large integers and ignored build metadata', () => {
  const chain = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0'];
  for (let index = 1; index < chain.length; index++) assert.equal(semverCheck(chain[index - 1], chain[index], '>=0.0.0', 'include').precedence, -1);
  assert.equal(semverCheck('9007199254740993.0.0', '9007199254740992.0.0', '>=0.0.0', 'explicit').precedence, 1);
  assert.equal(semverCheck('1.0.0+one', '1.0.0+two', '=1.0.0', 'explicit').precedence, 0);
  for (const bad of ['01.0.0', '1.0.0-01', 'v1.0.0', '1.0']) assert.throws(() => semverCheck(bad, '1.0.0', '^1.0.0', 'explicit'));
});
test('compatibility checks make zero-major bounds, OR branches and prerelease exclusion explicit', () => {
  const check = (v: string, range: string, policy = 'explicit') => semverCheck(v, '0.0.0', range, policy).satisfies;
  assert.equal(check('0.2.9', '^0.2.3'), true); assert.equal(check('0.3.0', '^0.2.3'), false);
  assert.equal(check('0.0.4', '^0.0.3'), false); assert.equal(check('1.3.0', '~1.2.3'), false);
  assert.equal(check('2.0.0', '>=1.0.0 <2.0.0 || =2.0.0'), true);
  assert.equal(check('1.2.4-beta', '^1.2.3'), false); assert.equal(check('1.2.4-beta', '^1.2.3', 'include'), true);
  assert.equal(check('1.2.3-beta.2', '>=1.2.3-beta.1 <1.3.0'), true);
  assert.equal(check('1.3.0-beta', '^1.2.3', 'include'), true);
  assert.equal(check('2.0.0-beta', '^1.2.3', 'include'), false);
  assert.throws(() => check('1.0.0', '1.x'));
});
test('CIDR uses exact IPv4 range/membership and explicit /31 /32 host semantics', () => {
  const network = cidrView('192.168.1.42/24', '192.168.2.1');
  assert.equal(network.network, '192.168.1.0/24'); assert.equal(network.broadcast, '192.168.1.255');
  assert.equal(network.usable?.count, '254'); assert.equal(network.membership?.contains, false);
  assert.equal(cidrView('10.0.0.1/31', '10.0.0.0').usable?.count, '2');
  assert.equal(cidrView('10.0.0.1/31', '').broadcast, null);
  assert.equal(cidrView('10.0.0.1/32', '').usable?.first, '10.0.0.1');
  assert.equal(cidrView('1.2.3.4/0', '').addressCount, '4294967296');
});
test('IPv6 compression, host bits and huge prefixes remain exact without subnet enumeration', () => {
  const result = cidrView('2001:0db8:0:0:1::42/64', '2001:db8::ffff');
  assert.equal(result.network, '2001:db8::/64'); assert.equal(result.addressCount, '18446744073709551616');
  assert.equal(result.membership?.contains, true); assert.equal(result.broadcast, null);
  assert.equal(cidrView('::/0', '').addressCount, (1n << 128n).toString());
  assert.equal(cidrView('::1/128', '').first, '::1');
  for (const bad of ['01.2.3.4/24', '256.0.0.1/24', ':::/64', '1::2::3/64', 'fe80::1%eth0/64', '::/129', '::ffff:192.0.2.1/128']) assert.throws(() => cidrView(bad, ''));
  assert.throws(() => cidrView('::/0', '127.0.0.1'), /same address family/);
});

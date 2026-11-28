import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../public/runtimes/jscpp/', import.meta.url);
const original = await readFile(new URL('JSCPP.es5.min.js', root));
if (createHash('sha256').update(original).digest('hex') !== 'e73047b962bd8fa92faf493873b38990b63df876e67dc0a7dfc7c0fc046e7fdd') {
  throw new Error('Unrecognized JSCPP source. Review the adapter before updating its pinned input.');
}
const needle = 'if(p.debug)return a.start(s,u),a;';
const source = original.toString('utf8');
if (source.split(needle).length !== 2) throw new Error('JSCPP AST export patch must match exactly once.');
await writeFile(new URL('JSCPP.debug.js', root), source.replace(needle, 'if(p.debug)return a.ast=g.ast,a.start(s,u),a;'));
console.log('Built JSCPP.debug.js: one AST export; execution and parser unchanged.');

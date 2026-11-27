import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../public/runtimes/wasi/', import.meta.url);
await mkdir(root, { recursive: true });
const files = [
  'wasmedge_quickjs.wasm', 'python-3.11.3.wasm', 'python-3.11.3.tar.gz',
  'clang.wasm', 'clang-fs.tar.gz', 'wasm-ld.wasm',
];
const entries = [];
for (const file of files) {
  const url = `https://runno.dev/langs/${file}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (file.endsWith('.wasm') && bytes.subarray(0, 4).toString('hex') !== '0061736d') throw new Error(`${file}: not WebAssembly`);
  if (file.endsWith('.gz') && bytes.subarray(0, 2).toString('hex') !== '1f8b') throw new Error(`${file}: not gzip`);
  const stored = file.replace('.tar.gz', '.tar.bin');
  await writeFile(new URL(stored, root), bytes);
  entries.push({ file: stored, url, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  console.log(`${file}: ${bytes.length} bytes`);
}
await writeFile(new URL('PROVENANCE.json', root), JSON.stringify({ retrievedAt: new Date().toISOString(), entries }, null, 2) + '\n');

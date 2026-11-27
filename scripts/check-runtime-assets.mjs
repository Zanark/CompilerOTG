import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../public/runtimes/', import.meta.url);
if (process.argv.includes('--record')) {
  const files = [];
  for (const entry of await readdir(root, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || entry.name === 'manifest.json') continue;
    const path = relative(fileURLToPath(root), `${entry.parentPath}/${entry.name}`).replaceAll('\\', '/');
    const bytes = await readFile(new URL(path, root));
    files.push({ path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  await writeFile(new URL('manifest.json', root), JSON.stringify({
    schema: 1,
    roslynRevision: 'c19ad8ee486e59061514697f8b63755cb6f1d300',
    files,
  }, null, 2) + '\n');
}
const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
for (const entry of manifest.files) {
  const bytes = await readFile(new URL(entry.path, root));
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (bytes.length !== entry.bytes || digest !== entry.sha256) throw new Error(`Runtime asset changed: ${entry.path}`);
}
console.log(`Verified ${manifest.files.length} exact runtime assets.`);

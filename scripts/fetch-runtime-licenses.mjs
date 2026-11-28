import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import tar from '@obsidize/tar-browserify';

if (process.argv.includes('--additional')) {
  await additionalNotices();
  process.exit(0);
}

const root = new URL('../public/runtimes/licenses/', import.meta.url);
await mkdir(root, { recursive: true });
const sources = {
  'Runno-MIT.txt': 'https://raw.githubusercontent.com/taybenlor/runno/main/LICENSE',
  'Python-3.11.3.txt': 'https://raw.githubusercontent.com/python/cpython/v3.11.3/LICENSE',
  'LLVM-8.0.1.txt': 'https://raw.githubusercontent.com/llvm/llvm-project/llvmorg-8.0.1/llvm/LICENSE.TXT',
  'libcxx-8.0.1.txt': 'https://raw.githubusercontent.com/llvm/llvm-project/llvmorg-8.0.1/libcxx/LICENSE.TXT',
  'libcxxabi-8.0.1.txt': 'https://raw.githubusercontent.com/llvm/llvm-project/llvmorg-8.0.1/libcxxabi/LICENSE.TXT',
  'WasmEdge-QuickJS-Apache-2.txt': 'https://raw.githubusercontent.com/second-state/wasmedge-quickjs/main/LICENSE',
  'QuickJS-MIT.txt': 'https://raw.githubusercontent.com/bellard/quickjs/master/LICENSE',
  'wasm-clang.txt': 'https://raw.githubusercontent.com/binji/wasm-clang/master/LICENSE',
};
for (const [file, url] of Object.entries(sources)) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  await writeFile(new URL(file, root), await response.text());
  console.log(file);
}

async function additionalNotices() {
  const root = new URL('../public/licenses/additional/', import.meta.url);
  const archives = new URL('../public/runtimes/licenses/', import.meta.url);
  const entries = [];
  async function retain(file, bytes, source) {
    const destination = new URL(file, root);
    if (!destination.href.startsWith(root.href)) throw new Error('Invalid notice path.');
    await mkdir(new URL('./', destination), { recursive: true });
    await writeFile(destination, bytes);
    entries.push({ file, source, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  async function download(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }
  for (const [name, version] of [
    ['wasmoon', '1.16.0'], ['@johnnymorganz/stylua', '2.6.0'], ['@prettier/plugin-php', '0.26.0'],
    ['sql-formatter', '15.10.0'], ['@types/emscripten', '1.39.10'], ['argparse', '2.0.1'],
    ['commander', '2.20.3'], ['discontinuous-range', '1.0.0'], ['linguist-languages', '9.5.0'],
    ['moo', '0.5.3'], ['nearley', '2.20.1'], ['php-parser', '3.7.0'], ['randexp', '0.4.6'], ['ret', '0.1.15'],
  ]) {
    const directory = new URL(`../node_modules/${name}/`, import.meta.url);
    const metadata = JSON.parse(await readFile(new URL('package.json', directory), 'utf8'));
    if (metadata.version !== version) throw new Error(`Unexpected ${name} version.`);
    for (const file of await readdir(directory)) {
      if (!/^(license|copying|thirdpartynotice)/i.test(file)) continue;
      await retain(`${name.replaceAll('/', '-').replace('@', '')}-${version}/${file}`,
        await readFile(new URL(file, directory)), `npm:${name}@${version}/${file}`);
    }
  }
  for (const [file, url] of Object.entries({
    'Lua-5.4.5-lua.h': 'https://raw.githubusercontent.com/lua/lua/be908a7d4d8130264ad67c5789169769f824c5d1/lua.h',
    'SQLite-copyright.html': 'https://sqlite.org/copyright.html',
    'SQLite-WASI-vfs.c': 'https://raw.githubusercontent.com/wapm-packages/sqlite/master/src/vfs.c',
    'SQLite-WASI-os.c': 'https://raw.githubusercontent.com/wapm-packages/sqlite/master/src/os.c',
    'railroad-diagrams-CC0.txt': 'https://creativecommons.org/publicdomain/zero/1.0/legalcode.txt',
    'zlib-1.2.13.txt': 'https://raw.githubusercontent.com/madler/zlib/v1.2.13/LICENSE',
    'libpng-1.6.39.txt': 'https://raw.githubusercontent.com/pnggroup/libpng/v1.6.39/LICENSE',
    'libjpeg-turbo-2.1.5.1.md': 'https://raw.githubusercontent.com/libjpeg-turbo/libjpeg-turbo/2.1.5.1/LICENSE.md',
    'libjpeg-turbo-2.1.5.1-README.ijg': 'https://raw.githubusercontent.com/libjpeg-turbo/libjpeg-turbo/2.1.5.1/README.ijg',
    'libjpeg-turbo-2.1.5.1-turbojpeg.txt': 'https://raw.githubusercontent.com/libjpeg-turbo/libjpeg-turbo/2.1.5.1/turbojpeg.c',
    'libxml2-2.11.4.txt': 'https://raw.githubusercontent.com/GNOME/libxml2/v2.11.4/Copyright',
    'oniguruma-6.9.8.txt': 'https://raw.githubusercontent.com/kkos/oniguruma/v6.9.8/COPYING',
    'PCRE2-10.40.txt': 'https://raw.githubusercontent.com/PCRE2Project/pcre2/pcre2-10.40/LICENCE',
    'Emscripten-LICENSE': 'https://raw.githubusercontent.com/emscripten-core/emscripten/main/LICENSE',
  })) await retain(file, await download(url), url);
  for (const [file, url, extractPhpNotices] of [
    ['PHP-8.2.0-source.tar.bin', 'https://codeload.github.com/php/php-src/tar.gz/refs/tags/php-8.2.0', true],
    ['PHP-WASI-build-source.tar.bin', 'https://codeload.github.com/vmware-labs/webassembly-language-runtimes/tar.gz/6e7674cf52edb8299bf34d4f7cb0a385c6ff728d', false],
    ['StyLua-2.6.0-source.tar.bin', 'https://codeload.github.com/JohnnyMorganz/StyLua/tar.gz/refs/tags/v2.6.0', false],
  ]) {
    const bytes = await download(url);
    if (bytes.subarray(0, 2).toString('hex') !== '1f8b') throw new Error(`${file}: not gzip`);
    await mkdir(archives, { recursive: true });
    await writeFile(new URL(file, archives), bytes);
    entries.push({ file: `../../runtimes/licenses/${file}`, source: url, bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex') });
    if (extractPhpNotices) {
      for (const entry of tar.Tarball.extract(gunzipSync(bytes))) {
        if (!entry.isFile() || !/(?:^|\/)(?:LICEN[CS]E|COPYING|NOTICE)[^/]*$/i.test(entry.fileName)) continue;
        await retain(`php-source/${entry.fileName.replace(/^[^/]+\//, '')}`, entry.content, `${url}#${entry.fileName}`);
      }
    }
  }
  await retain('PROVENANCE.json', Buffer.from(JSON.stringify({ retrievedAt: new Date().toISOString(), entries }, null, 2) + '\n'),
    'CompilerOTG acquisition receipt');
  console.log(`Retained ${entries.length - 1} original notices/source archives.`);
}

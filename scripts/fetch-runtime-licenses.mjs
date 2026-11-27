import { mkdir, writeFile } from 'node:fs/promises';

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

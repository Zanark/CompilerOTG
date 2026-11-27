# CompilerOnTheGo

A browser-local coding workspace, built for static GitHub Pages hosting.

**Live IDE:** https://zanark.github.io/CompilerOnTheGo/

**Run JavaScript, TypeScript, Python, C, C++ and C# on your device.**
Monaco provides syntax highlighting, JS/TS semantic IntelliSense and labelled
snippet/word suggestions for the other languages. Includes supplied stdin,
console output, Stop, automatic execution limits, local autosave, portable
project import/export, and responsive light/dark themes.

Java is **editor-only; execution is unavailable** pending a compatible isolated
runtime. Scratch-like blocks are a future direction, not implemented.

## Run locally

```powershell
npm ci --ignore-scripts
npm run dev
```

Use Node.js 22.12+ or a newer supported LTS. Production output is a static
`dist` directory; `npm run build` verifies vendored runtime assets before building.
GitHub serves files, not submitted programs. No execution server, account,
source-upload API or API key is needed.

## Know the limits

Console programs only: no DOM, Node.js, arbitrary native libraries or package
installation. Python uses CPython 3.11; C/C++ use Clang 8 with C17/C++17;
C# uses Roslyn/.NET WebAssembly. Runtime downloads are substantial, particularly
on first use. Execution stops after 15 seconds, startup after four minutes;
combined displayed output is capped at 64,000 characters.

Disposable opaque-origin contexts protect the editor's saved workspace, but
browser memory has no hard per-program quota. **Do not run untrusted code or
enter secrets.** Local saves are not cloud backups: export important work.
See [product boundaries](docs/product.md) and [runtime notices](docs/runtime-assets.md).

## Start here

- [Contributor contract](AGENTS.md)
- [Documentation guide](docs/README.md)
- [Development workflow](docs/development.md)
- [Product boundaries and open decisions](docs/product.md)
- [Workstream index](TODO/00_INDEX.todo)
- [GitHub tracking and recovery](docs/github-tracking.md)

## Local checks

Python 3.11+ is needed for foundation/tracking checks, not browser execution.

```powershell
python -m unittest discover -s tests -p "test_*.py"
npm run test:unit
npm run build
npx playwright install chromium
npm test
```

Browser tests own a disposable production preview on port 4173. See the
[development guide](docs/development.md) for ownership and live verification.
Publication evidence is recorded separately from local checks in the
[delivery workstream](TODO/06_PAGES_DELIVERY.todo).
See [deployment and verification](docs/deployment.md) for the published revision.

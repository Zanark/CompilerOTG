import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import TypeScriptWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { languages, languageFor, type LanguageId } from './languages.ts';
import { newWorkspace, parseWorkspace, STORAGE_KEY, MAX_SOURCE, MAX_INPUT, MAX_IMPORT } from './workspace.ts';
import { Execution } from './execution.ts';
import { errorText, OUTPUT_LIMIT, type RunEvent } from './protocol.ts';
import './style.css';

self.MonacoEnvironment = {
  getWorker: (_module, label) => label === 'typescript' || label === 'javascript' ? new TypeScriptWorker() : new EditorWorker(),
};

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="./" aria-label="CompilerOnTheGo home"><span class="brand-icon" aria-hidden="true">&lt;/&gt;</span><span>Compiler<span class="brand-soft">OnTheGo</span><small>YOUR BROWSER. YOUR WORKSPACE.</small></span></a>
    <span class="local-badge"><i></i> Runs on your device</span>
    <nav aria-label="Workspace actions">
      <button id="import" class="quiet" title="Import a saved project">Import</button>
      <button id="export" class="quiet" title="Download all language documents">Export project <span aria-hidden="true">↗</span></button>
      <button id="theme" class="icon-button" aria-label="Switch to light theme" title="Switch theme">☀</button>
      <a class="github" href="https://github.com/Zanark/CompilerOnTheGo" target="_blank" rel="noopener noreferrer" aria-label="View source on GitHub">GitHub ↗</a>
    </nav>
  </header>
  <main>
    <section class="intro"><div><p class="eyebrow"><span></span> A LITTLE SPACE FOR BIG IDEAS</p><h1>What will you build <em>today?</em></h1><p>Pick a language. Follow a thought. Make it run.</p></div><div class="intro-note"><strong>No setup. No execution server.</strong><span>Real compilers, right in your browser.</span></div></section>
    <div id="notice" role="alert" hidden></div>
    <section class="workspace" aria-label="Coding workspace">
      <div class="editor-column">
        <div class="toolbar">
          <label class="language-label">Language <select id="language" aria-label="Programming language">${languages.map(language => `<option value="${language.id}">${language.name}</option>`).join('')}</select></label>
          <div class="run-actions"><button id="stop" class="stop-button" disabled>■ Stop</button><button id="run" class="run-button">▶ Run code <kbd>Ctrl ↵</kbd></button></div>
        </div>
        <div class="filebar"><span class="file-tab"><span id="file-icon">JS</span><span id="filename">main.js</span><span class="file-dot" aria-hidden="true"></span></span><button id="reset" class="text-button">Reset example</button></div>
        <div id="editor" aria-label="Source code editor"></div>
        <div class="editor-footer"><span id="completion"></span><span id="cursor">Ln 1, Col 1</span></div>
      </div>
      <aside class="io-column" aria-label="Program input and output">
        <section class="output-panel"><div class="panel-heading"><h2><span aria-hidden="true">›_</span> Console</h2><button id="clear" class="text-button">Clear</button></div><div id="console" role="log" aria-label="Program output" aria-live="polite"><div class="console-empty"><span aria-hidden="true">⌘</span><strong>Your next idea starts here.</strong><p>Run your code to see output.<br>Everything executes on your device.</p></div></div><div class="output-footer"><span id="run-state" role="status">Ready when you are</span><span id="elapsed"></span></div></section>
        <section class="input-panel"><div class="panel-heading"><h2>Standard input</h2><span class="optional">OPTIONAL</span></div><label class="sr-only" for="stdin">Standard input supplied before execution</label><textarea id="stdin" spellcheck="false" maxlength="${MAX_INPUT}" placeholder="Input your program needs, one value per line…"></textarea><p class="input-note">Provided before Run · EOF after the last character</p></section>
      </aside>
    </section>
    <div class="workspace-meta"><span><span class="tiny-dot"></span><span id="save-state" role="status">Saved on this device</span></span><span id="runtime"></span></div>
    <section class="details"><div><h2>Small workspace. Real possibilities.</h2><p>Six executable languages. Real browser-local execution. No account needed. Your project stays in this browser unless you export it.</p></div><details><summary>Runtime, privacy &amp; autocomplete details</summary><p>JavaScript and TypeScript have semantic IntelliSense. Python, C, C++, C# and Java offer snippets, keywords and document-word suggestions, not full language servers. Compiler errors appear in the console.</p><p>Runtimes load on demand and can be large. Console programs only: no DOM, Node.js, native operating-system access, arbitrary package installation or server. C/C++ use Clang 8 with C17/C++17. JavaScript/TypeScript input uses <code>prompt()</code> or <code>readLine()</code>.</p><p>Programs run in disposable contexts with 15-second execution and four-minute startup limits, and 64,000 characters of combined output. Browser memory is not a hard per-program quota. Do not run code you do not trust.</p><p>Java is editor-only: execution is unavailable until a compatible isolated runtime is verified. No Java runtime or third-party execution service is loaded. Java documents remain editable and exportable.</p><p>Local saves are browser/profile-specific, not cloud backups. Export to keep a portable copy. Block-based, Scratch-like programming is a future direction, not implemented here.</p></details></section>
  </main>
  <footer><span>CompilerOnTheGo <span class="footer-divider">/</span> Less setup. More possibility.</span><span>Made for curious minds.</span></footer>
  <input id="project-file" type="file" accept=".json,application/json" hidden />
`;

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const notice = element<HTMLDivElement>('notice');
function warn(message: string) { notice.textContent = message; notice.hidden = false; }
let workspace = newWorkspace();
let storageWritable = true;
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) workspace = parseWorkspace(saved);
} catch (error) {
  storageWritable = false;
  warn(`Saved workspace could not be loaded: ${errorText(error)} Your existing saved data has not been overwritten. Export your work before leaving.`);
}

const editor = monaco.editor.create(element('editor'), {
  theme: workspace.theme === 'dark' ? 'vs-dark' : 'vs',
  fontFamily: '"Cascadia Code", "SFMono-Regular", Consolas, monospace',
  fontSize: 14, lineHeight: 24, padding: { top: 22, bottom: 20 },
  minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false,
  editContext: false,
  smoothScrolling: true, tabSize: 4, insertSpaces: true,
  wordBasedSuggestions: 'currentDocument', quickSuggestions: true,
  bracketPairColorization: { enabled: true },
});
const models = new Map<LanguageId, monaco.editor.ITextModel>();
for (const language of languages) {
  const model = monaco.editor.createModel(workspace.documents[language.id].source, language.id, monaco.Uri.parse(`file:///${language.file}`));
  models.set(language.id, model);
  model.onDidChangeContent(() => {
    workspace.documents[language.id].source = model.getValue();
    scheduleSave();
  });
}
monaco.typescript.typescriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ES2020,
  module: monaco.typescript.ModuleKind.None,
  strict: true, noEmit: true,
});
const snippets: Partial<Record<LanguageId, [string, string][]>> = {
  python: [['print', 'print(${1:value})'], ['for', 'for ${1:item} in ${2:items}:\n    ${0:pass}'], ['def', 'def ${1:name}(${2:args}):\n    ${0:pass}'], ['input', 'input(${1:""})']],
  c: [['printf', 'printf("${1:Hello}\\\\n"${2});'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    $0\n}'], ['scanf', 'scanf("${1:%d}", &${2:value});']],
  cpp: [['cout', 'std::cout << ${1:value} << std::endl;'], ['cin', 'std::cin >> ${1:value};'], ['for', 'for (const auto& ${1:item} : ${2:items}) {\n    $0\n}']],
  csharp: [['Console.WriteLine', 'Console.WriteLine(${1:value});'], ['Console.ReadLine', 'Console.ReadLine()'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++)\n{\n    $0\n}']],
  java: [['System.out.println', 'System.out.println(${1:value});'], ['main', 'public static void main(String[] args) {\n    $0\n}'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    $0\n}']],
};
for (const language of languages) {
  const entries = snippets[language.id];
  if (!entries) continue;
  monaco.languages.registerCompletionItemProvider(language.id, {
    provideCompletionItems(model, position) {
      const word = model.getWordUntilPosition(position);
      return { suggestions: entries.map(([label, insertText]) => ({
        label, insertText, detail: 'Starter snippet (not semantic analysis)',
        kind: monaco.languages.CompletionItemKind.Snippet,
        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
      })) };
    },
  });
}
const selector = element<HTMLSelectElement>('language');
const stdin = element<HTMLTextAreaElement>('stdin');
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function save() {
  if (!storageWritable) { element('save-state').textContent = 'Not saved · export your project'; return; }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    element('save-state').textContent = 'Saved on this device';
  } catch (error) {
    element('save-state').textContent = 'Save failed · export your project';
    warn(`Browser storage failed: ${errorText(error)} Export your project to avoid losing edits.`);
  }
}
function scheduleSave() {
  element('save-state').textContent = storageWritable ? 'Saving…' : 'Not saved · export your project';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 250);
}
function applyTheme() {
  document.documentElement.dataset.theme = workspace.theme;
  monaco.editor.setTheme(workspace.theme === 'dark' ? 'vs-dark' : 'vs');
  const theme = element<HTMLButtonElement>('theme');
  theme.textContent = workspace.theme === 'dark' ? '☀' : '☾';
  theme.setAttribute('aria-label', `Switch to ${workspace.theme === 'dark' ? 'light' : 'dark'} theme`);
}
function selectLanguage() {
  selector.value = workspace.active;
  const language = languageFor(workspace.active);
  editor.setModel(models.get(workspace.active)!);
  stdin.value = workspace.documents[workspace.active].stdin;
  element('filename').textContent = language.file;
  element('file-icon').textContent = language.short;
  element('completion').textContent = language.completion;
  element('runtime').textContent = language.runtime;
  const unavailable = workspace.active === 'java';
  element<HTMLButtonElement>('run').disabled = unavailable || !element<HTMLButtonElement>('stop').disabled;
  element('run').title = unavailable ? 'Java execution is unavailable; editing and export still work.' : 'Run code on your device';
  if (element<HTMLButtonElement>('stop').disabled) {
    element('run-state').textContent = unavailable ? 'Java execution unavailable · editor only' : 'Ready when you are';
  }
}
selector.onchange = () => { workspace.active = selector.value as LanguageId; selectLanguage(); save(); };
stdin.oninput = () => { workspace.documents[workspace.active].stdin = stdin.value; scheduleSave(); };
element('theme').onclick = () => { workspace.theme = workspace.theme === 'dark' ? 'light' : 'dark'; applyTheme(); save(); };
editor.onDidChangeCursorPosition(({ position }) => { element('cursor').textContent = `Ln ${position.lineNumber}, Col ${position.column}`; });
applyTheme();
selectLanguage();
if (!storageWritable) element('save-state').textContent = 'Not saved · export your project';

const execution = new Execution();
const runButton = element<HTMLButtonElement>('run');
const stopButton = element<HTMLButtonElement>('stop');
const consolePanel = element('console');
let running = false;
let outputSize = 0;
let started = 0;
function finish(text: string, error = false) {
  running = false;
  runButton.disabled = workspace.active === 'java';
  stopButton.disabled = true;
  element('run-state').textContent = text;
  element('run-state').classList.toggle('failed', error);
  element('elapsed').textContent = `${((performance.now() - started) / 1000).toFixed(2)}s total`;
}
function appendOutput(text: string, stream: 'stdout' | 'stderr' = 'stdout') {
  const span = document.createElement('span');
  span.className = stream;
  span.textContent = text.slice(0, Math.max(0, OUTPUT_LIMIT - outputSize));
  outputSize += text.length;
  consolePanel.append(span);
  consolePanel.scrollTop = consolePanel.scrollHeight;
}
function receive(event: RunEvent) {
  if (event.type === 'status') element('run-state').textContent = event.text;
  if (event.type === 'running') element('run-state').textContent = 'Running on your device…';
  if (event.type === 'output') appendOutput(event.text, event.stream);
  if (event.type === 'done') {
    if (!consolePanel.textContent) appendOutput('(Program completed without output.)\n');
    finish(`Exited with code ${event.exitCode}`, event.exitCode !== 0);
  }
  if (event.type === 'error') {
    appendOutput(`\n${event.text}\n`, 'stderr');
    finish('Run failed', true);
  }
}
function run() {
  if (running) return;
  if (workspace.active === 'java') { warn('Java execution is unavailable. You can edit and export Java documents.'); return; }
  const document = workspace.documents[workspace.active];
  if (document.source.length > MAX_SOURCE) { warn('Source exceeds the 128,000-character limit. Reduce it before running.'); return; }
  save();
  running = true;
  outputSize = 0;
  started = performance.now();
  consolePanel.replaceChildren();
  runButton.disabled = true;
  stopButton.disabled = false;
  element('run-state').classList.remove('failed');
  element('run-state').textContent = 'Starting isolated runtime…';
  element('elapsed').textContent = '';
  execution.start({
    language: workspace.active, source: document.source, stdin: document.stdin,
    base: new URL('./', location.href).href,
  }, receive);
}
runButton.onclick = run;
editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, run);
stopButton.onclick = () => {
  execution.dispose();
  appendOutput('\nExecution stopped.\n', 'stderr');
  finish('Stopped');
};
element('clear').onclick = () => { consolePanel.replaceChildren(); outputSize = 0; };
addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); }
});
addEventListener('pagehide', () => { clearTimeout(saveTimer); save(); execution.dispose(); });
element('reset').onclick = () => {
  if (confirm(`Replace your ${languageFor(workspace.active).name} code with its starter example?`)) {
    models.get(workspace.active)!.setValue(languageFor(workspace.active).sample);
  }
};
element('export').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'compiler-on-the-go.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const fileInput = element<HTMLInputElement>('project-file');
element('import').onclick = () => fileInput.click();
fileInput.onchange = async () => {
  try {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT) throw new Error('Project exceeds the 2 MB import limit.');
    const imported = parseWorkspace(await file.text());
    if (!confirm('Replace all language documents with this imported project?')) return;
    execution.dispose();
    if (running) finish('Stopped for import');
    workspace = imported;
    for (const language of languages) models.get(language.id)!.setValue(workspace.documents[language.id].source);
    storageWritable = true;
    notice.hidden = true;
    selectLanguage();
    applyTheme();
    save();
  } catch (error) { warn(`Import failed: ${errorText(error)} Your workspace was not replaced.`); }
  finally { fileInput.value = ''; }
};

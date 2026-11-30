import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import TypeScriptWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { languages, languageFor, supportsDebug as languageSupportsDebug, debugDescription, cppDebugSample, type LanguageId } from './languages.ts';
import { newWorkspace, parseWorkspace, serializeWorkspace, parseTabName, tabFilename, STORAGE_KEY, MAX_SOURCE, MAX_INPUT, MAX_IMPORT } from './workspace.ts';
import { Execution } from './execution.ts';
import { errorText, OUTPUT_LIMIT, type RunEvent } from './protocol.ts';
import { applyEditorTheme, createAppearance, themeControlMarkup } from './appearance.ts';
import { editorThemes, pairedTheme, resolveTheme, themeMode } from './editor-themes.ts';
import { action, icon } from './icons.ts';
import { formatDocument } from './formatting.ts';
import { createWallpapers, wallpaperMarkup } from './wallpapers.ts';
import { createPaneLayout } from './layout.ts';
import { createWorkbench } from './workbench.ts';
import { createDsaWorkbench } from './dsa-workbench.ts';
import { createPracticeTools } from './practice-tools.ts';
import { createTutorial } from './tutorial.ts';
import { createDsaCollection } from './practice-state.ts';
import type { SourceDocument } from './workbench-state.ts';
import './style.css';

self.MonacoEnvironment = {
  getWorker: (_module, label) => label === 'typescript' || label === 'javascript' ? new TypeScriptWorker() : new EditorWorker(),
};

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  ${wallpaperMarkup()}
  <header class="topbar">
    <div class="nav-editor"><div class="brand-links"><a class="brand" href="./" aria-label="CompilerOTG home"><img class="brand-icon" src="./favicon.svg" width="34" height="34" alt="" /><span>Compiler<span class="brand-accent">OTG</span></span></a>
      <a id="github" class="icon-button" href="https://github.com/Zanark/CompilerOTG" target="_blank" rel="noopener noreferrer" aria-label="CompilerOTG on GitHub (opens in a new tab)" title="View source on GitHub">${icon('github')}</a></div>
    <button id="dsa" class="dsa-launch" title="Language-aware data structures and algorithms">${icon('workbench')}<span>DSA library</span></button></div>
    <nav aria-label="Workspace actions">
      <select id="editor-theme" aria-label="Code editor theme" title="Theme · editor, windows and wallpaper">${editorThemes.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select>
      ${action('import', 'Import project', 'import')}
      ${action('export', 'Export project', 'export')}
      ${action('help', 'Help', 'help')}
      <button id="theme" class="theme-toggle" aria-label="Switch to light theme">${themeControlMarkup()}</button>
      ${action('appearance', 'Wallpaper settings', 'menu')}
    </nav>
  </header>
  <div id="workspace-view" role="tablist" aria-label="Workspace view">
    <button role="tab" id="view-library" aria-selected="true">Library</button>
    <button role="tab" id="view-editor" aria-selected="false" tabindex="-1">Editor</button>
    <button role="tab" id="view-console" aria-selected="false" tabindex="-1">Console</button>
  </div>
  <main>
    <div id="notice" role="alert" hidden><span id="notice-message"></span>${action('dismiss-notice', 'Dismiss notification', 'close')}</div>
    <section class="workspace" aria-label="Coding workspace">
      <div id="editor-pane" class="editor-column">
        <div class="toolbar">
          <label class="language-label"><span class="sr-only">Language</span><img id="language-logo" src="./languages/javascript.svg" width="32" height="32" alt="" /><select id="language" aria-label="Programming language">${languages.map(language => `<option value="${language.id}">${language.name}</option>`).join('')}</select></label>
          <div class="run-actions">${action('stop', 'Stop', 'stop', 'stop-button', true)}${action('debug', 'Debug', 'debug', 'debug-button')}${action('run', 'Run code', 'play', 'run-button')}</div>
        </div>
        <div class="filebar"><div class="tab-strip"><div id="code-tabs" role="tablist" aria-label="Code tabs"></div>${action('new-tab', 'New code tab', 'plus')}</div><div class="file-actions">
          ${action('workbench', 'Workspace tools', 'workbench')}
          ${action('rename-tab', 'Rename current tab', 'rename')}
          ${action('download-tab', 'Download current tab', 'download')}
          ${action('toggle-breakpoint', 'Toggle breakpoint at cursor', 'breakpoint')}
          ${action('toggle-editor-wrap', 'Wrap editor lines', 'wrap', 'wrap-toggle')}
          ${action('format', 'Format code', 'format')}
          ${action('copy', 'Copy formatted code', 'copy')}
          ${action('reset', 'Reset example', 'reset')}
          ${action('editor-fullscreen', 'Enter editor fullscreen', 'expand')}
        </div></div>
        <div id="editor" aria-label="Source code editor"></div>
        <div class="editor-footer"><span id="completion"></span><span id="code-status" role="status"></span><span id="cursor">Ln 1, Col 1</span></div>
      </div>
      <div id="column-resizer" class="pane-resizer column-resizer" role="separator" aria-label="Resize editor and output columns" aria-orientation="vertical" aria-controls="editor-pane console-pane" tabindex="0"></div>
      <aside class="io-column" aria-label="Program input and output">
        <div id="io-views" role="tablist" aria-label="Input and output view">
          <button role="tab" id="io-output" aria-selected="true">Output</button>
          <button role="tab" id="io-input" aria-selected="false" tabindex="-1">Input</button>
          <button role="tab" id="io-debugger" aria-selected="false" tabindex="-1">Debugger</button>
        </div>
        <section id="console-pane" class="output-panel"><div class="panel-heading"><h2>Console</h2><div class="panel-actions">${action('toggle-console-wrap', 'Wrap console lines', 'wrap', 'wrap-toggle')}${action('clear', 'Clear console', 'clear')}${action('console-fullscreen', 'Enter console fullscreen', 'expand')}</div></div><div id="console" role="log" aria-label="Program output" aria-live="polite"><span class="console-empty">Output</span></div><div class="output-footer"><span id="run-state" role="status">Ready</span><span id="elapsed"></span></div></section>
        <div id="debug-resizer" class="pane-resizer row-resizer" role="separator" aria-label="Resize console and debugger" aria-orientation="horizontal" aria-controls="console-pane debugger-panel" tabindex="0" hidden></div>
        <details id="debugger-panel" class="debugger-panel"><summary>Debugger</summary>
          <div class="debug-controls">${action('continue', 'Continue', 'continue', '', true)}${action('step', 'Step into', 'step', '', true)}${action('pause', 'Pause', 'pause', '', true)}${action('toggle-debugger-wrap', 'Wrap debugger lines', 'wrap', 'wrap-toggle')}</div>
          <p id="debug-location" role="status">JS/TS · synchronous ES5-compatible debugging</p>
          <button id="debug-example" hidden>Load C++ debug example</button>
          <div id="breakpoint-list" aria-label="Breakpoints"></div>
          <dl id="variables" aria-label="Variables"></dl>
        </details>
        <div id="input-resizer" class="pane-resizer row-resizer" role="separator" aria-label="Resize debugger and input" aria-orientation="horizontal" aria-controls="debugger-panel input-pane" tabindex="0"></div>
        <section id="input-pane" class="input-panel"><div class="panel-heading"><h2>Standard input</h2></div><label class="sr-only" for="stdin">Standard input supplied before execution</label><textarea id="stdin" spellcheck="false" maxlength="${MAX_INPUT}" placeholder="Input before execution"></textarea></section>
      </aside>
      <div id="height-resizer" class="pane-resizer row-resizer workspace-height-resizer" role="separator" aria-label="Resize workspace height" aria-orientation="horizontal" aria-controls="editor-pane console-pane" tabindex="0"></div>
    </section>
  </main>
  <dialog id="help-dialog" aria-labelledby="help-title"><div class="dialog-heading"><h2 id="help-title">Workspace help</h2>${action('close-help', 'Close help', 'close')}</div>
    <p><span id="save-state" role="status">Saved on this device</span> · <span id="runtime"></span></p>
    <button id="start-tutorial" class="tutorial-launch">Start guided tutorial</button>
    <p>One highlighted step at a time. Jump between chapters or close anytime; your program never changes or runs.</p>
    <details><summary>Full reference and runtime limits</summary>
    <p>The four-square Workspace tools button in the file toolbar opens source-file import, local project checkpoints, original code recipes and editor-view settings. Ctrl/Cmd + Shift + P opens searchable workspace commands, tabs and themes; use arrow keys and Enter, or click a result. Monaco's own F1 editor commands remain available.</p>
    <p>Source files open as new named independent tabs, never as a linked multi-file project. UTF-8 only; up to 16 files, 128,000 characters per source and 2 MB per project. Checkpoints explicitly copy all project documents, input and breakpoints to this browser/profile; they are not encrypted or cloud-backed. Up to six checkpoints/2 MB total; restore replaces the entire project after confirmation. Export portable backups. Editor font/wrap/minimap/whitespace/line-number preferences are separate from project JSON and do not rewrite source.</p>
    <p>Use + New code tab beside the file strip for an independent program. Each tab keeps its own language buffers, input and breakpoints. Double-click a tab, press F2 on it or use Rename current tab to name it; the current language supplies its file extension. Download current tab saves exactly that source file. Export project separately backs up all tabs and names as JSON. Arrow keys, Home and End switch focused tabs. Every tab can close, including the original; edited tabs require confirmation and the last close leaves an empty workspace. The console is shared: one program runs at a time, not a linked multi-file project. Debugging/formatting lock tab changes. Export important work; total project import/export size is 2 MB.</p>
    <p>Ctrl/Cmd + Enter runs your program. Set breakpoints in the left gutter or with F9. Debug offers pause, step into, continue and live variables. JS/TS uses a synchronous ES5 interpreter with source maps; async/await, modules and newer runtime APIs are unsupported. C# uses real .NET with source checkpoints for synchronous console programs; user async, delegates, custom constructors/accessors and virtual/interface methods are unsupported. C/C++ uses the JSCPP educational interpreter for functions, loops, arrays, pointers and basic stdio/iostream; it is not a Clang debugger and does not support STL containers, classes or full C17/C++17. Normal Run is unchanged. Other languages have no qualified debugger.</p>
    <p>JS/TS have semantic IntelliSense. Other languages have snippets and document-word completion. Java is editor-only.</p>
    <p>Format (Shift + Alt + F) uses Prettier for JS/TS/PHP, Ruff for Python, StyLua for Lua, SQL Formatter for SQLite and ClangFormat for C/C++/C#/Java, entirely in a worker on your device. Copy formats the entire document without editing it. Formatting is not compilation or a correctness check. Theme selection updates the editor, all windows and the matching wallpaper. Default (theme) uses DeepSeaFoam / Harbor Daylight. The sun/moon button switches the selected family's dark and light variants.</p>
    <p>PHP 8.2 is a console-style CGI build, not a web server or CLI; read the input panel as a request body with fopen("php://input", "r") and fgets(), not STDIN or php://stdin. Lua 5.4 supports native io.read/write. SQL uses SQLite with a fresh in-memory database per Run and no standard input. SQL shell errors without an exact source line remain in the console.</p>
    <p>Each pane has its own fullscreen control; Escape returns to the workspace. Reported run errors highlight their source lines. Unlocated runtime or infrastructure failures remain in the console; source edits clear stale highlights.</p>
    <p>The bent-arrow wrap icons in the editor toolbar, Console header and open Debugger controls independently toggle visual word wrapping. Highlighted means on. They preserve exact code/output and paused state, persist on this browser, and remain usable while debugging. Editor settings offers the same choices and Reset view settings. The navbar GitHub icon opens this website's source repository in a new tab.</p>
    <p>The navbar hamburger opens wallpaper settings. Brightness affects only the image. Built-in photos are self-hosted; custom files stay on this device, while HTTPS image links contact their host. Wallpaper-only changes never change the theme. Selecting a theme or switching its mode restores its matching background; your custom image remains available in settings. Wallpaper settings/files are separate from project exports.</p>
    <p>Console programs only; no DOM, Node.js, package installation or execution server. Input is supplied before execution, followed by EOF. Runtimes download on demand. Startup: 4 minutes; cumulative active execution: 15 seconds; output: 64,000 characters. Paused inspection does not consume execution time.</p>
    <p>Do not run untrusted code or enter secrets. Browser memory is not a hard per-program quota. Saves belong to this browser/profile, not a cloud backup. Export important work.</p>
    <p>DeepSeaFoam / Harbor Daylight palettes. <a href="https://github.com/Zanark/CompilerOTG" target="_blank" rel="noopener noreferrer">Source and runtime notices</a>.</p>
    </details>
  </dialog>
  <input id="project-file" type="file" accept=".json,application/json" hidden />
`;

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const notice = element<HTMLDivElement>('notice');
const noticeMessage = element('notice-message');
function warn(message: string) { noticeMessage.textContent = message; notice.hidden = false; }
function clearWarning(message: string) {
  if (noticeMessage.textContent === message) { notice.hidden = true; noticeMessage.textContent = ''; }
}
element('dismiss-notice').onclick = () => {
  notice.hidden = true;
  element('dsa').focus({ preventScroll: true });
  window.dispatchEvent(new Event('resize'));
};
notice.addEventListener('keydown', event => { if (event.key === 'Escape') element('dismiss-notice').click(); });
function workspaceView(view: string, focus = false) {
  document.body.dataset.workspaceView = view;
  for (const name of ['library', 'editor', 'console']) {
    const tab = element(`view-${name}`);
    tab.setAttribute('aria-selected', String(name === view));
    tab.tabIndex = name === view ? 0 : -1;
    if (focus && name === view) tab.focus({ preventScroll: true });
  }
  window.dispatchEvent(new Event('resize'));
}
workspaceView('library');
function ioView(view: string, focus = false) {
  document.body.dataset.ioView = view;
  for (const name of ['output', 'input', 'debugger']) {
    const tab = element(`io-${name}`);
    tab.setAttribute('aria-selected', String(name === view)); tab.tabIndex = name === view ? 0 : -1;
    if (focus && name === view) tab.focus({ preventScroll: true });
  }
  if (view === 'debugger') element<HTMLDetailsElement>('debugger-panel').open = true;
  window.dispatchEvent(new Event('resize'));
}
ioView('output');
for (const name of ['output', 'input', 'debugger']) {
  element(`io-${name}`).onclick = () => ioView(name);
  element(`io-${name}`).onkeydown = event => {
    const names = ['output', 'input', 'debugger'];
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    ioView(names[event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (names.indexOf(name) + (event.key === 'ArrowRight' ? 1 : 2)) % 3], true);
  };
}
for (const name of ['library', 'editor', 'console']) {
  element(`view-${name}`).onclick = () => workspaceView(name);
  element(`view-${name}`).onkeydown = event => {
    const names = ['library', 'editor', 'console'];
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    workspaceView(names[event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (names.indexOf(name) + (event.key === 'ArrowRight' ? 1 : 2)) % 3], true);
  };
}
let workspace = newWorkspace();
let storageWritable = true;
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) workspace = parseWorkspace(saved);
} catch (error) {
  storageWritable = false;
  warn(`Saved workspace could not be loaded: ${errorText(error)} Your existing saved data has not been overwritten. Export your work before leaving.`);
}
const tabId = () => workspace.activeTab ?? 'primary';
const hasDocument = () => !workspace.primaryClosed || workspace.activeTab !== undefined;
const tabState = (id: string) => id === 'primary' ? workspace : workspace.tabs!.find(tab => tab.id === id)!;
let current = tabState(tabId());

const editor = monaco.editor.create(element('editor'), {
  theme: workspace.theme === 'dark' ? 'vs-dark' : 'vs',
  fontFamily: '"Cascadia Code", "SFMono-Regular", Consolas, monospace',
  fontSize: 14, lineHeight: 24, padding: { top: 22, bottom: 20 },
  minimap: { enabled: false }, automaticLayout: true, scrollBeyondLastLine: false,
  editContext: false, roundedSelection: false, glyphMargin: true,
  smoothScrolling: true, tabSize: 4, insertSpaces: true,
  wordBasedSuggestions: 'currentDocument', quickSuggestions: true,
  bracketPairColorization: { enabled: true },
});
const emptyEditor = document.createElement('div');
emptyEditor.id = 'empty-editor';
emptyEditor.hidden = true;
emptyEditor.innerHTML = '<h2>No open tabs</h2><p>Open a new tab to start coding.</p><button id="empty-new-tab">New tab</button>';
element('editor').append(emptyEditor);
const models = new Map<string, monaco.editor.ITextModel>();
const viewStates = new Map<string, monaco.editor.ICodeEditorViewState>();
const breakpointDecorations = new Map<string, string[]>();
let replacingWorkspace = false;
let debugging = false;
let paused = false;
let running = false;
let formattingActive = false;
let practiceActive = false;
let cancelPractice: (() => void) | undefined;
let dsaWorkbench: ReturnType<typeof createDsaWorkbench> | undefined;
let runSource: { tab: string; model: monaco.editor.ITextModel; source: string; version: number } | undefined;
const errorDecorations = new Map<string, string[]>();
function clearErrors(model: monaco.editor.ITextModel) {
  const key = model.uri.toString();
  monaco.editor.setModelMarkers(model, 'execution', []);
  errorDecorations.set(key, model.deltaDecorations(errorDecorations.get(key) ?? [], []));
  if (editor.getModel() === model && element('code-status').textContent?.startsWith('Error at line')) element('code-status').textContent = '';
}
const executionLine = editor.createDecorationsCollection();
function modelFor(languageId: LanguageId) {
  const language = languageFor(languageId);
  const key = `file:///tabs/${tabId()}/${language.file}`;
  const existing = models.get(key);
  if (existing) return existing;
  const owner = current;
  const model = monaco.editor.createModel(owner.documents[language.id].source, language.id, monaco.Uri.parse(key));
  models.set(key, model);
  model.onDidChangeContent(() => {
    if (replacingWorkspace) return;
    clearErrors(model);
    owner.documents[language.id].source = model.getValue();
    const points = (breakpointDecorations.get(key) ?? [])
      .map(id => model.getDecorationRange(id)?.startLineNumber).filter((line): line is number => line !== undefined);
    if (owner.documents[language.id].breakpoints) owner.documents[language.id].breakpoints = [...new Set(points)].sort((a, b) => a - b);
    if (owner === current && current.active === language.id) renderBreakpoints();
    scheduleSave();
  });
  return model;
}
monaco.typescript.typescriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ES2020,
  module: monaco.typescript.ModuleKind.None,
  strict: true, noEmit: true,
  // TypeScript's Force (3) keeps standalone tab programs out of each other's globals.
  moduleDetection: 3,
});
monaco.typescript.javascriptDefaults.setCompilerOptions({
  ...monaco.typescript.javascriptDefaults.getCompilerOptions(), moduleDetection: 3,
});
for (const defaults of [monaco.typescript.typescriptDefaults, monaco.typescript.javascriptDefaults]) {
  defaults.setModeConfiguration({
    ...defaults.modeConfiguration, documentRangeFormattingEdits: false,
  });
}
const snippets: Partial<Record<LanguageId, [string, string][]>> = {
  python: [['print', 'print(${1:value})'], ['for', 'for ${1:item} in ${2:items}:\n    ${0:pass}'], ['def', 'def ${1:name}(${2:args}):\n    ${0:pass}'], ['input', 'input(${1:""})']],
  c: [['printf', 'printf("${1:Hello}\\\\n"${2});'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    $0\n}'], ['scanf', 'scanf("${1:%d}", &${2:value});']],
  cpp: [['cout', 'std::cout << ${1:value} << std::endl;'], ['cin', 'std::cin >> ${1:value};'], ['for', 'for (const auto& ${1:item} : ${2:items}) {\n    $0\n}']],
  csharp: [['Console.WriteLine', 'Console.WriteLine(${1:value});'], ['Console.ReadLine', 'Console.ReadLine()'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++)\n{\n    $0\n}']],
  java: [['System.out.println', 'System.out.println(${1:value});'], ['main', 'public static void main(String[] args) {\n    $0\n}'], ['for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    $0\n}']],
  php: [['echo', 'echo ${1:"Hello"} . "\\\\n";'], ['foreach', 'foreach (${1:items} as \\$${2:item}) {\n    $0\n}'], ['fgets', 'fgets(${1:fopen("php://input", "r")})']],
  lua: [['print', 'print(${1:value})'], ['for', 'for ${1:i} = 1, ${2:count} do\n    $0\nend'], ['function', 'local function ${1:name}(${2:args})\n    $0\nend'], ['io.read', 'io.read("${1:*l}")']],
  sql: [['select', 'SELECT ${1:*}\nFROM ${2:table_name}\nWHERE ${3:condition};'], ['create', 'CREATE TABLE ${1:table_name} (\n    ${2:id} INTEGER PRIMARY KEY,\n    ${3:name} TEXT\n);'], ['insert', 'INSERT INTO ${1:table_name} (${2:columns})\nVALUES (${3:values});']],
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
const runButton = element<HTMLButtonElement>('run');
const stopButton = element<HTMLButtonElement>('stop');
const supportsDebug = () => hasDocument() && languageSupportsDebug(current.active);
function decorateBreakpoints(language: LanguageId) {
  const model = modelFor(language);
  const key = model.uri.toString();
  const ids = model.deltaDecorations(breakpointDecorations.get(key) ?? [],
    (current.documents[language].breakpoints ?? []).map(line => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        glyphMarginClassName: 'breakpoint-glyph', glyphMarginHoverMessage: { value: `Breakpoint · line ${line}` },
        stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      },
    })));
  breakpointDecorations.set(key, ids);
}
function renderBreakpoints() {
  const list = element('breakpoint-list');
  list.replaceChildren();
  for (const line of current.documents[current.active].breakpoints ?? []) {
    const chip = document.createElement('span');
    chip.className = 'breakpoint-chip';
    const label = document.createElement('span');
    label.textContent = `L${line}`;
    const button = document.createElement('button');
    button.className = 'icon-button';
    button.innerHTML = icon('close');
    button.setAttribute('aria-label', `Remove breakpoint at line ${line}`);
    button.title = `Remove breakpoint at line ${line}`;
    button.disabled = debugging || practiceActive;
    button.onclick = () => toggleBreakpoint(line);
    chip.append(label, button);
    list.append(chip);
  }
}
function toggleBreakpoint(line = editor.getPosition()?.lineNumber) {
  if (!supportsDebug() || debugging || practiceActive || line === undefined) return;
  const document = current.documents[current.active];
  const points = new Set(document.breakpoints ?? []);
  if (points.has(line)) points.delete(line);
  else {
    if (points.size >= 1000) { warn('A document supports at most 1,000 breakpoints.'); return; }
    points.add(line);
  }
  document.breakpoints = [...points].sort((a, b) => a - b);
  decorateBreakpoints(current.active);
  renderBreakpoints();
  element<HTMLDetailsElement>('debugger-panel').open = true;
  save();
}
element('toggle-breakpoint').onclick = () => toggleBreakpoint();
editor.addCommand(monaco.KeyCode.F9, () => toggleBreakpoint());
editor.onMouseDown(event => {
  if (event.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN && event.target.position) {
    toggleBreakpoint(event.target.position.lineNumber);
  }
});
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function save() {
  if (!storageWritable) { element('save-state').textContent = 'Not saved · export your project'; return; }
  try {
    localStorage.setItem(STORAGE_KEY, serializeWorkspace(workspace));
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
const appearance = createAppearance(element<HTMLButtonElement>('theme'));
const paneLayout = createPaneLayout(warn);
const wallpapers = createWallpapers(warn, () => {
  if (!noticeMessage.textContent?.startsWith('Wallpaper not changed: ')) return;
  noticeMessage.textContent = '';
  notice.hidden = true;
});
function applyTheme(animate = false, resetWallpaper = false) {
  const variant = resolveTheme(workspace.editorTheme ?? 'auto', workspace.theme);
  workspace.theme = themeMode(variant);
  appearance.apply(workspace.theme, animate);
  element<HTMLSelectElement>('editor-theme').value = workspace.editorTheme ?? 'auto';
  applyEditorTheme(element('editor'), variant);
  wallpapers.setTheme(workspace.theme, workspace.editorTheme ?? 'auto', resetWallpaper);
}
element<HTMLSelectElement>('editor-theme').onchange = () => {
  const selected = editorThemes.find(([id]) => id === element<HTMLSelectElement>('editor-theme').value);
  if (!selected) return;
  workspace.editorTheme = selected[0];
  applyTheme(false, true);
  save();
};
const help = element<HTMLDialogElement>('help-dialog');
element('help').onclick = () => help.showModal();
element('close-help').onclick = () => help.close();
function selectLanguage() {
  const previous = editor.getModel();
  const view = editor.saveViewState();
  if (previous && view) viewStates.set(previous.uri.toString(), view);
  const open = hasDocument();
  emptyEditor.hidden = open;
  element('editor').toggleAttribute('data-empty', !open);
  if (!open) {
    editor.setModel(null);
    stdin.value = '';
    for (const id of ['completion', 'code-status', 'cursor']) element(id).textContent = '';
    element('runtime').textContent = 'Open a tab to start coding';
    element('debugger-panel').hidden = true;
    element('debug-example').hidden = true;
    if (!running) element('run-state').textContent = 'No open tabs';
    renderTabs();
    debugControls();
    paneLayout.refresh();
    return;
  }
  selector.value = current.active;
  const language = languageFor(current.active);
  element<HTMLImageElement>('language-logo').src = `./languages/${language.id}.svg`;
  const model = modelFor(current.active);
  editor.setModel(model);
  const restored = viewStates.get(model.uri.toString());
  if (restored) editor.restoreViewState(restored);
  decorateBreakpoints(current.active);
  renderTabs();
  const errors = monaco.editor.getModelMarkers({ resource: model.uri, owner: 'execution' });
  element('code-status').textContent = errors.length ? `Error at line ${errors[errors.length - 1].startLineNumber}` : '';
  editor.updateOptions({ glyphMargin: supportsDebug() });
  stdin.value = current.documents[current.active].stdin;
  element('completion').textContent = language.completion;
  element('runtime').textContent = language.runtime;
  const unavailable = current.active === 'java';
  element<HTMLButtonElement>('run').disabled = unavailable || formattingActive || !element<HTMLButtonElement>('stop').disabled;
  element('run').title = unavailable ? 'Java execution is unavailable; editing and export still work.' : 'Run code on your device';
  element<HTMLButtonElement>('debug').disabled = !supportsDebug() || running || formattingActive;
  element('debug').title = supportsDebug() ? debugDescription(current.active) : 'No qualified debugger for this language';
  if (!debugging) element('debug-location').textContent = debugDescription(current.active);
  element('debug-example').hidden = current.active !== 'cpp';
  element<HTMLButtonElement>('toggle-breakpoint').disabled = !supportsDebug() || debugging;
  element('debugger-panel').hidden = !supportsDebug();
  paneLayout.refresh();
  renderBreakpoints();
  if (element<HTMLButtonElement>('stop').disabled) {
    element('run-state').textContent = unavailable ? 'Java execution unavailable · editor only' : 'Ready';
  }
  debugControls();
}
function selectTab(id: string) {
  if (debugging || formattingActive || practiceActive) return;
  if (id === 'primary') delete workspace.activeTab;
  else workspace.activeTab = id;
  current = tabState(id);
  selectLanguage();
  save();
}
function updateTabControls() {
  const locked = debugging || formattingActive || practiceActive;
  element<HTMLButtonElement>('new-tab').disabled = locked;
  for (const id of ['rename-tab', 'download-tab']) element<HTMLButtonElement>(id).disabled = locked || !hasDocument();
  for (const button of element('code-tabs').querySelectorAll<HTMLButtonElement>('button')) {
    button.disabled = locked || (running && button.dataset.closeTab === runSource?.tab);
  }
  dsaWorkbench?.refresh();
}
function renameTab(id = tabId()) {
  if (!hasDocument() || debugging || formattingActive || practiceActive) return;
  const state = tabState(id);
  const file = languageFor(state.active).file;
  const extension = file.slice(file.lastIndexOf('.'));
  const value = prompt('Tab name (the current language supplies the file extension):', state.name ?? file.slice(0, -extension.length));
  if (value === null) return;
  let name: string;
  try {
    const text = value.trim();
    name = parseTabName(text.toLowerCase().endsWith(extension.toLowerCase()) ? text.slice(0, -extension.length) : text);
    serializeWorkspace(id === 'primary' ? { ...workspace, name } : {
      ...workspace, tabs: workspace.tabs!.map(tab => tab.id === id ? { ...tab, name } : tab),
    });
  } catch (error) { warn(`Tab not renamed: ${errorText(error)} Your existing name and code were preserved.`); return; }
  state.name = name;
  renderTabs();
  save();
}
function renderTabs() {
  const tabs = element('code-tabs');
  tabs.replaceChildren();
  const entries = [...workspace.primaryClosed ? [] : [{ id: 'primary', state: workspace }], ...(workspace.tabs ?? []).map(tab => ({ id: tab.id, state: tab }))];
  for (const [index, { id, state }] of entries.entries()) {
    const language = languageFor(state.active);
    const selected = id === tabId();
    const entry = document.createElement('span');
    entry.className = 'tab-entry';
    const button = document.createElement('button');
    button.id = `code-tab-${id}`;
    button.className = 'file-tab';
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(selected));
    button.setAttribute('aria-controls', 'editor');
    const filename = tabFilename(state);
    button.setAttribute('aria-label', `${filename} (${language.name}), tab ${index + 1}`);
    button.title = `${filename} - double-click or press F2 to rename`;
    button.tabIndex = selected ? 0 : -1;
    const mark = document.createElement('span');
    mark.className = 'file-icon';
    mark.textContent = language.short;
    const name = document.createElement('span');
    name.textContent = index && !state.name ? `${filename} · ${index + 1}` : filename;
    if (selected) { mark.id = 'file-icon'; name.id = 'filename'; }
    button.append(mark, name);
    button.onclick = () => { selectTab(id); element(`code-tab-${id}`).focus(); };
    button.ondblclick = () => renameTab(id);
    button.onkeydown = event => {
      if (event.key === 'F2') { event.preventDefault(); renameTab(id); return; }
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + entries.length) % entries.length;
      selectTab(entries[next].id);
      element(`code-tab-${entries[next].id}`).focus();
    };
    entry.append(button);
    {
      const close = document.createElement('button');
      close.className = 'icon-button close-tab';
      close.innerHTML = icon('close');
      close.dataset.closeTab = id;
      close.setAttribute('aria-label', `Close tab ${index + 1}`);
      close.title = `Close tab ${index + 1}`;
      close.tabIndex = selected ? 0 : -1;
      close.onclick = () => {
        if (debugging || formattingActive || practiceActive || (running && id === runSource?.tab)) return;
        const edited = languages.some(language => {
          const document = state.documents[language.id];
          return document.source !== language.sample || document.stdin !== '' || !!document.breakpoints?.length;
        });
        if (edited && !confirm('Close this tab and remove all of its code, input and breakpoints? Export important work first.')) return;
        const next = entries[index - 1] ?? entries[index + 1];
        if (id === tabId() && next) selectTab(next.id);
        if (id === 'primary') {
          workspace.primaryClosed = true;
          workspace.documents = newWorkspace().documents;
          delete workspace.name;
        } else workspace.tabs = workspace.tabs!.filter(tab => tab.id !== id);
        if (!next) {
          delete workspace.activeTab;
          current = workspace;
          selectLanguage();
        }
        for (const [key, model] of models) {
          if (!key.startsWith(`file:///tabs/${id}/`)) continue;
          model.dispose();
          models.delete(key);
          breakpointDecorations.delete(key);
          errorDecorations.delete(key);
          viewStates.delete(key);
        }
        renderTabs();
        (hasDocument() ? element(`code-tab-${tabId()}`) : element('new-tab')).focus();
        save();
      };
      entry.append(close);
    }
    tabs.append(entry);
  }
  updateTabControls();
  document.getElementById(`code-tab-${tabId()}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
element('rename-tab').onclick = () => renameTab();
element('new-tab').onclick = () => {
  if (debugging || formattingActive || practiceActive) return;
  const id = crypto.randomUUID();
  const tab = { id, active: current.active, documents: newWorkspace().documents };
  const tabs = [...workspace.tabs ?? [], tab];
  try { serializeWorkspace({ ...workspace, tabs, activeTab: id }); }
  catch (error) { warn(`New tab not opened: ${errorText(error)} Your existing tabs were preserved.`); return; }
  workspace.tabs = tabs;
  selectTab(id);
  editor.focus();
};
element('empty-new-tab').onclick = () => element('new-tab').click();
selector.onchange = () => { current.active = selector.value as LanguageId; selectLanguage(); save(); };
stdin.oninput = () => { current.documents[current.active].stdin = stdin.value; scheduleSave(); };
element('theme').onclick = () => {
  workspace.theme = workspace.theme === 'dark' ? 'light' : 'dark';
  workspace.editorTheme = pairedTheme(workspace.editorTheme ?? 'auto', workspace.theme);
  applyTheme(true, true);
  save();
};
editor.onDidChangeCursorPosition(({ position }) => { element('cursor').textContent = `Ln ${position.lineNumber}, Col ${position.column}`; });
applyTheme();
selectLanguage();
if (!storageWritable) element('save-state').textContent = 'Not saved · export your project';

const execution = new Execution();
const consolePanel = element('console');
let outputSize = 0;
let started = 0;
function debugControls() {
  element<HTMLButtonElement>('continue').disabled = !debugging || !paused;
  element<HTMLButtonElement>('step').disabled = !debugging || !paused;
  element<HTMLButtonElement>('pause').disabled = !debugging || paused;
  element<HTMLButtonElement>('debug').disabled = !supportsDebug() || running || formattingActive;
  runButton.disabled = !hasDocument() || current.active === 'java' || running || formattingActive;
  element<HTMLButtonElement>('format').disabled = !hasDocument() || debugging || formattingActive || practiceActive;
  element<HTMLButtonElement>('copy').disabled = !hasDocument() || formattingActive || practiceActive;
  element<HTMLButtonElement>('toggle-breakpoint').disabled = !supportsDebug() || debugging || practiceActive;
  element<HTMLButtonElement>('reset').disabled = !hasDocument() || debugging || practiceActive;
  element<HTMLButtonElement>('import').disabled = practiceActive;
  element<HTMLButtonElement>('debug-example').disabled = running || formattingActive;
  selector.disabled = !hasDocument() || debugging || formattingActive || practiceActive;
  stdin.disabled = !hasDocument();
  stdin.readOnly = debugging || practiceActive;
  const sourceLocked = !hasDocument() || debugging || practiceActive;
  editor.updateOptions({ readOnly: sourceLocked, domReadOnly: sourceLocked, tabIndex: hasDocument() ? 0 : -1 });
  updateTabControls();
  renderBreakpoints();
}
function finish(text: string, error = false) {
  if (debugging) {
    element('debug-location').textContent = text;
    element('variables').replaceChildren();
  }
  running = false;
  debugging = false;
  paused = false;
  executionLine.clear();
  debugControls();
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
  if (event.type === 'paused') {
    paused = true;
    const text = `Paused at line ${event.line}`;
    element('run-state').textContent = text;
    element('debug-location').textContent = text;
    element<HTMLDetailsElement>('debugger-panel').open = true;
    executionLine.set([{ range: new monaco.Range(event.line, 1, event.line, 1), options: { isWholeLine: true, className: 'debug-current-line' } }]);
    editor.revealLineInCenterIfOutsideViewport(event.line);
    const variables = element('variables');
    variables.replaceChildren();
    for (const variable of event.variables) {
      const row = document.createElement('div');
      row.className = 'variable';
      const name = document.createElement('dt');
      const value = document.createElement('dd');
      name.textContent = variable.name;
      value.textContent = variable.value;
      row.append(name, value);
      variables.append(row);
    }
    debugControls();
  }
  if (event.type === 'output') appendOutput(event.text, event.stream);
  if (event.type === 'diagnostic' && runSource) {
    const model = runSource.model;
    const key = model.uri.toString();
    if (!model.isDisposed() && model.getVersionId() === runSource.version && model.getValue() === runSource.source
      && event.line <= model.getLineCount()) {
      const column = Math.min(event.column, model.getLineMaxColumn(event.line));
      const markers = monaco.editor.getModelMarkers({ resource: model.uri, owner: 'execution' });
      if (markers.length >= 20) return;
      monaco.editor.setModelMarkers(model, 'execution', [...markers, {
        startLineNumber: event.line, startColumn: column, endLineNumber: event.line,
        endColumn: model.getLineMaxColumn(event.line), message: event.message, severity: monaco.MarkerSeverity.Error,
      }]);
      errorDecorations.set(key, model.deltaDecorations(errorDecorations.get(key) ?? [],
        monaco.editor.getModelMarkers({ resource: model.uri, owner: 'execution' }).map(marker => ({
          range: new monaco.Range(marker.startLineNumber, 1, marker.startLineNumber, 1),
          options: { isWholeLine: true, className: 'run-error-line', glyphMarginClassName: 'run-error-glyph',
            glyphMarginHoverMessage: { value: marker.message, isTrusted: false } },
        }))));
      if (editor.getModel() === model) {
        element('code-status').textContent = `Error at line ${event.line}`;
        editor.revealLineInCenterIfOutsideViewport(event.line);
      }
    }
  }
  if (event.type === 'done') {
    if (!consolePanel.textContent) appendOutput('(Program completed without output.)\n');
    finish(`Exited with code ${event.exitCode}`, event.exitCode !== 0);
  }
  if (event.type === 'error') {
    const message = `\n${event.text.slice(0, OUTPUT_LIMIT - 2)}\n`;
    let excess = Math.max(0, (consolePanel.textContent?.length ?? 0) + message.length - OUTPUT_LIMIT);
    // Keep the failure visible even when the program has filled its output allowance.
    while (excess > 0 && consolePanel.lastElementChild) {
      const last = consolePanel.lastElementChild;
      const text = last.textContent ?? '';
      const removed = Math.min(excess, text.length);
      if (removed === text.length) last.remove();
      else last.textContent = text.slice(0, text.length - removed);
      excess -= removed;
    }
    outputSize = consolePanel.textContent?.length ?? 0;
    appendOutput(message, 'stderr');
    finish('Run failed', true);
  }
}
function run(debug = false) {
  if (!hasDocument()) { warn('Open a code tab before running a program.'); return; }
  if (running || formattingActive) return;
  if (debug && !supportsDebug()) { warn('No qualified debugger is available for this language.'); return; }
  if (current.active === 'java') { warn('Java execution is unavailable. You can edit and export Java documents.'); return; }
  const document = current.documents[current.active];
  if (document.source.length > MAX_SOURCE) { warn('Source exceeds the 128,000-character limit. Reduce it before running.'); return; }
  save();
  const model = modelFor(current.active);
  clearErrors(model);
  runSource = { tab: tabId(), model, source: document.source, version: model.getVersionId() };
  running = true;
  debugging = debug;
  paused = false;
  executionLine.clear();
  debugControls();
  if (debug) {
    element<HTMLDetailsElement>('debugger-panel').open = true;
    element('debug-location').textContent = `Starting ${languageFor(current.active).name} debugger…`;
    element('variables').replaceChildren();
  }
  outputSize = 0;
  started = performance.now();
  consolePanel.replaceChildren();
  runButton.disabled = true;
  stopButton.disabled = false;
  element('run-state').classList.remove('failed');
  element('run-state').textContent = 'Starting isolated runtime…';
  element('elapsed').textContent = '';
  execution.start({
    language: current.active, source: document.source, stdin: document.stdin,
    base: new URL('./', location.href).href,
    debug, breakpoints: document.breakpoints,
  }, receive);
}
runButton.onclick = () => run();
element('debug').onclick = () => run(true);
editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => run());
for (const command of ['continue', 'step'] as const) {
  element(command).onclick = () => {
    if (!debugging || !paused) return;
    paused = false;
    executionLine.clear();
    element('run-state').textContent = 'Resuming debugger…';
    element('debug-location').textContent = 'Running…';
    element('variables').replaceChildren();
    debugControls();
    execution.command(command);
  };
}
element('pause').onclick = () => execution.command('pause');
stopButton.onclick = () => {
  if (cancelPractice) { cancelPractice(); return; }
  execution.dispose();
  appendOutput('\nExecution stopped.\n', 'stderr');
  finish('Stopped');
};
element('clear').onclick = () => { consolePanel.replaceChildren(); outputSize = 0; };
for (const language of languages) {
  monaco.languages.registerDocumentFormattingEditProvider(language.id, {
    displayName: 'CompilerOTG formatter',
    async provideDocumentFormattingEdits(model, _options, token) {
      if (debugging || formattingActive || practiceActive) throw new Error('Finish the active editor action before formatting.');
      const version = model.getVersionId();
      formattingActive = true;
      debugControls();
      element('code-status').textContent = `Formatting ${language.file}…`;
      try {
        const code = await formatDocument(language.id, model.getValue());
        if (token.isCancellationRequested || version !== model.getVersionId()) {
          throw new Error('Source changed while formatting. Your edits were preserved; format again.');
        }
        element('code-status').textContent = 'Formatted';
        return [{ range: model.getFullModelRange(), text: code }];
      } catch (error) {
        element('code-status').textContent = 'Format failed';
        warn(`Format failed: ${errorText(error)} Your code was not changed.`);
        throw error;
      } finally { formattingActive = false; debugControls(); }
    },
  });
}
element('format').onclick = () => {
  editor.focus();
  void editor.getAction('editor.action.formatDocument')?.run().catch(error => warn(`Format failed: ${errorText(error)}`));
};
element('copy').onclick = async () => {
  if (!hasDocument() || formattingActive || practiceActive) return;
  const language = languageFor(current.active);
  try {
    if (!navigator.clipboard) throw new Error('Clipboard access is unavailable in this browser/context.');
    formattingActive = true;
    debugControls();
    element('code-status').textContent = `Copying ${language.file}…`;
    const formatted = formatDocument(language.id, modelFor(language.id).getValue());
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
      await Promise.all([formatted, navigator.clipboard.write([
        new ClipboardItem({ 'text/plain': formatted.then(code => new Blob([code], { type: 'text/plain' })) }),
      ])]);
    } else await navigator.clipboard.writeText(await formatted);
    element('code-status').textContent = `Copied formatted ${language.file}`;
  } catch (error) {
    element('code-status').textContent = 'Copy failed';
    warn(`Copy failed: ${errorText(error)} Your code was not changed.`);
  } finally { formattingActive = false; debugControls(); }
};
for (const name of ['editor', 'console'] as const) {
  const button = element<HTMLButtonElement>(`${name}-fullscreen`);
  const pane = element(`${name}-pane`);
  button.disabled = !document.fullscreenEnabled;
  button.onclick = async () => {
    try {
      if (document.fullscreenElement === pane) await document.exitFullscreen();
      else await pane.requestFullscreen();
    } catch (error) { warn(`Fullscreen failed: ${errorText(error)}`); }
  };
}
document.addEventListener('fullscreenchange', () => {
  for (const name of ['editor', 'console'] as const) {
    const active = document.fullscreenElement === element(`${name}-pane`);
    const button = element<HTMLButtonElement>(`${name}-fullscreen`);
    const label = `${active ? 'Exit' : 'Enter'} ${name} fullscreen`;
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = icon(active ? 'collapse' : 'expand');
  }
  editor.layout();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.fullscreenElement) {
    void document.exitFullscreen().catch(error => warn(`Fullscreen failed: ${errorText(error)}`));
  }
}, true);
addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); }
});
addEventListener('pagehide', () => { clearTimeout(saveTimer); save(); cancelPractice?.(); execution.dispose(); });
element('reset').onclick = () => {
  if (practiceActive) return;
  if (confirm(`Replace your ${languageFor(current.active).name} code with its starter example?`)) {
    modelFor(current.active).setValue(languageFor(current.active).sample);
  }
};
element('debug-example').onclick = () => {
  if (running || formattingActive || current.active !== 'cpp') return;
  if (confirm('Replace your C++ code and breakpoints with an educational debugger example? Export important work first.')) {
    current.documents.cpp.breakpoints = [];
    decorateBreakpoints('cpp');
    modelFor('cpp').setValue(cppDebugSample);
  }
};
function downloadFile(filename: string, text: string, type: string) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  } catch (error) { warn(`Download failed: ${errorText(error)} Your tabs were not changed.`); }
}
element('export').onclick = () => {
  let project: string;
  try { project = serializeWorkspace(workspace); }
  catch (error) { warn(`Export failed: ${errorText(error)} Your tabs were not changed.`); return; }
  downloadFile('compilerotg.json', project, 'application/json');
};
element('download-tab').onclick = () => {
  if (!hasDocument() || debugging || formattingActive || practiceActive) return;
  downloadFile(tabFilename(current), current.documents[current.active].source, 'text/plain;charset=utf-8');
};
const fileInput = element<HTMLInputElement>('project-file');
element('import').onclick = () => fileInput.click();
function replaceProject(imported: typeof workspace) {
  if (practiceActive) throw new Error('Finish or cancel practice execution before replacing the project.');
  clearTimeout(saveTimer);
  execution.dispose();
  if (running) finish('Stopped for project replacement');
  replacingWorkspace = true;
  editor.setModel(null);
  for (const model of models.values()) model.dispose();
  models.clear();
  viewStates.clear();
  errorDecorations.clear();
  breakpointDecorations.clear();
  runSource = undefined;
  workspace = imported;
  current = tabState(tabId());
  replacingWorkspace = false;
  storageWritable = true;
  notice.hidden = true;
  selectLanguage();
  applyTheme();
  save();
}
fileInput.onchange = async () => {
  try {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT) throw new Error('Project exceeds the 2 MB import limit.');
    const imported = parseWorkspace(await file.text());
    if (debugging || formattingActive || practiceActive) throw new Error('Finish debugging, formatting or practice execution before replacing the project.');
    if (!confirm('Replace all language documents with this imported project?')) return;
    replaceProject(imported);
  } catch (error) { warn(`Import failed: ${errorText(error)} Your workspace was not replaced.`); }
  finally { fileInput.value = ''; }
};
function addSources(documents: SourceDocument[]) {
  if (debugging || formattingActive || practiceActive) throw new Error('Finish debugging, formatting or practice execution before opening source files.');
  const additions = documents.map(document => {
    const documents = newWorkspace().documents;
    documents[document.language] = { source: document.source, stdin: '' };
    return { id: crypto.randomUUID(), name: document.name, active: document.language, documents };
  });
  if (!additions.length) return;
  const tabs = [...workspace.tabs ?? [], ...additions];
  const activeTab = additions[additions.length - 1].id;
  serializeWorkspace({ ...workspace, tabs, activeTab });
  workspace.tabs = tabs;
  selectTab(activeTab);
}
function insertSource(source: string, marker?: string) {
  const model = editor.getModel();
  const position = editor.getPosition();
  if (!model || !position || debugging || formattingActive || running) throw new Error('No editable source target.');
  if (marker && model.getValue().includes(marker)) throw new Error('This helper is already marked in this tab. Reuse it or rename/remove the earlier helper deliberately.');
  const offset = model.getOffsetAt(position);
  const text = `\n${source}\n`;
  const proposed = model.getValue().slice(0, offset) + text + model.getValue().slice(offset);
  if (proposed.length > MAX_SOURCE) throw new Error('Insertion exceeds the 128,000-character source limit.');
  const candidate = structuredClone(workspace);
  const owner = workspace.activeTab ? candidate.tabs!.find(tab => tab.id === workspace.activeTab)! : candidate;
  owner.documents[current.active].source = proposed;
  serializeWorkspace(candidate);
  editor.pushUndoStop();
  const applied = editor.executeEdits('cotg-insert', [{ range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column), text, forceMoveMarkers: true }]);
  editor.pushUndoStop();
  if (!applied) throw new Error('The editor rejected the insertion.');
  editor.focus();
}
const dsaCollection = createDsaCollection(warn);
const workbench = createWorkbench({
  editor, getWorkspace: () => workspace, locked: () => debugging || formattingActive || practiceActive,
  addSources, replaceProject, warn,
  clearWarning,
  commands: () => [
    { id: 'guided-tutorial', title: 'Guided tutorial', detail: 'Highlighted workspace and all thirty tools', keywords: 'onboarding walkthrough learn help', run: () => tutorial.start() },
    ...practiceTools.commands(),
    ...[
      ['new-tab', 'New code tab'], ['rename-tab', 'Rename current tab'], ['download-tab', 'Download current tab'],
      ['run', 'Run code'], ['debug', 'Start debugger'], ['stop', 'Stop execution'],
      ['format', 'Format code'], ['copy', 'Copy formatted code'], ['clear', 'Clear console'],
      ['import', 'Import project JSON'], ['export', 'Export project JSON'],
      ['appearance', 'Wallpaper and glass settings'], ['help', 'Workspace help'],
      ['dsa', 'DSA library: data structures and algorithms'],
    ].map(([id, title]) => ({
      id, title, detail: 'Workspace action',
      enabled: () => !element<HTMLButtonElement>(id).disabled,
      run: () => element<HTMLButtonElement>(id).click(),
    })),
    ...editorThemes.map(([id, name]) => ({
      id: `theme-${id}`, title: `Theme: ${name}`, detail: 'Appearance',
      run: () => {
        const select = element<HTMLSelectElement>('editor-theme');
        select.value = id;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      },
    })),
    ...Array.from(element('code-tabs').querySelectorAll<HTMLButtonElement>('[role="tab"]')).map(button => ({
      id: button.id, title: `Switch to ${button.getAttribute('aria-label')}`, detail: 'Open tabs',
      enabled: () => button.isConnected && !button.disabled, run: () => button.click(),
    })),
  ],
});
dsaWorkbench = createDsaWorkbench({
  showLibrary: () => workspaceView('library'),
  selection: () => ({ language: current.active, filename: hasDocument() ? tabFilename(current) : '', hasDocument: hasDocument() }),
  locked: () => debugging || formattingActive || running,
  warn,
  collection: dsaCollection,
  openExample: (language, name, source) => addSources([{ language, name, source }]),
  insert: insertSource,
});
const practiceTools = createPracticeTools({
  warn, clearWarning, collection: dsaCollection, insert: insertSource, focusEditor: () => editor.focus(),
  fragment() {
    const model = editor.getModel(), selection = editor.getSelection();
    if (!hasDocument() || !model) throw new Error('Choose a code tab first.');
    return { language: current.active, source: selection && !selection.isEmpty() ? model.getValueInRange(selection) : model.getValue() };
  },
  language: () => current.active,
  acquire(cancel) {
    if (!hasDocument() || running || debugging || formattingActive) throw new Error('Choose a code tab and finish execution/debugging/formatting first.');
    if (current.active === 'java') throw new Error('Java is editor-only; no qualified execution provider is available.');
    const program = current.documents[current.active];
    if (program.source.length > MAX_SOURCE || program.stdin.length > MAX_INPUT) throw new Error('Source or input exceeds the workspace execution limit.');
    const request = { language: current.active, source: program.source, stdin: program.stdin, base: new URL('./', document.baseURI).href, debug: false };
    save();
    running = practiceActive = true;
    cancelPractice = cancel;
    runSource = undefined;
    started = performance.now();
    stopButton.disabled = false;
    element('run-state').textContent = 'Practice owns execution...';
    element('run-state').classList.remove('failed');
    element('elapsed').textContent = '';
    debugControls();
    let released = false;
    return {
      request,
      release(message, failed = false) {
        if (released) return;
        released = true;
        cancelPractice = undefined;
        practiceActive = false;
        finish(message, failed);
      },
    };
  },
  openDsa: id => dsaWorkbench?.openPattern(id),
  applyInput(text) {
    if (!hasDocument() || debugging || formattingActive || running) throw new Error('Choose a code tab and finish execution/debugging/formatting first.');
    if (text.length > MAX_INPUT) throw new Error(`Input exceeds ${MAX_INPUT} characters.`);
    if (stdin.value && !confirm('Replace the current standard input with this generated input? Your program is unchanged.')) throw new Error('Replacement cancelled; previous input preserved.');
    stdin.value = text; current.documents[current.active].stdin = text; save();
  },
});
const tutorial = createTutorial({
  locked: () => running || debugging || formattingActive || !!document.fullscreenElement || element<HTMLDialogElement>('practice-dialog').open,
  warn,
  capture() {
    const previous = {
      view: document.body.dataset.workspaceView ?? 'library',
      io: document.body.dataset.ioView ?? 'output',
      library: !element('dsa-panel').hidden,
      dsaView: element('dsa-panel').dataset.view ?? 'browse',
      debugger: element<HTMLDetailsElement>('debugger-panel').open,
    };
    const restorePage = practiceTools.captureLauncherPage(), restoreSection = workbench.captureSection();
    for (const id of ['help-dialog', 'command-dialog', 'workbench-dialog']) {
      const dialog = element<HTMLDialogElement>(id);
      if (dialog.open) dialog.close();
    }
    return () => {
      const tools = element<HTMLDialogElement>('workbench-dialog');
      if (tools.open) tools.close();
      tools.classList.remove('tutorial-tool-preview');
      restoreSection(); restorePage();
      element(`dsa-tab-${previous.dsaView}`).click();
      dsaWorkbench?.preview(previous.library);
      workspaceView(previous.view); ioView(previous.io);
      element<HTMLDetailsElement>('debugger-panel').open = previous.debugger;
    };
  },
  prepare(step) {
    const tools = element<HTMLDialogElement>('workbench-dialog');
    if (tools.open) tools.close();
    tools.classList.toggle('tutorial-tool-preview', !!step.tool);
    if (step.tool) {
      workbench.open('practice');
      practiceTools.revealLauncher(step.tool);
    } else {
      if (element('dsa-panel').hidden) dsaWorkbench?.preview(true);
      if (step.view === 'library') element('dsa-tab-browse').click();
      if (step.view) workspaceView(step.view === 'input' || step.view === 'console' ? 'console' : step.view);
      if (step.view === 'input' || step.view === 'console') ioView(step.view === 'input' ? 'input' : 'output');
    }
  },
});
element('start-tutorial').onclick = () => tutorial.start();

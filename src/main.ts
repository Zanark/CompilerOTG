import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import TypeScriptWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { languages, languageFor, supportsDebug as languageSupportsDebug, debugDescription, cppDebugSample, type LanguageId } from './languages.ts';
import { newWorkspace, parseWorkspace, STORAGE_KEY, MAX_SOURCE, MAX_INPUT, MAX_IMPORT } from './workspace.ts';
import { Execution } from './execution.ts';
import { errorText, OUTPUT_LIMIT, type RunEvent } from './protocol.ts';
import { applyEditorTheme, createAppearance, themeControlMarkup } from './appearance.ts';
import { editorThemes, pairedTheme, resolveTheme, themeMode } from './editor-themes.ts';
import { action, icon } from './icons.ts';
import { formatDocument } from './formatting.ts';
import { createWallpapers, wallpaperMarkup } from './wallpapers.ts';
import { createPaneLayout } from './layout.ts';
import './style.css';

self.MonacoEnvironment = {
  getWorker: (_module, label) => label === 'typescript' || label === 'javascript' ? new TypeScriptWorker() : new EditorWorker(),
};

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  ${wallpaperMarkup()}
  <header class="topbar">
    <a class="brand" href="./" aria-label="CompilerOTG home"><img class="brand-icon" src="./favicon.svg" width="34" height="34" alt="" /><span>Compiler<span class="brand-accent">OTG</span></span></a>
    <nav aria-label="Workspace actions">
      <select id="editor-theme" aria-label="Code editor theme" title="Theme · editor, windows and wallpaper">${editorThemes.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select>
      ${action('import', 'Import project', 'import')}
      ${action('export', 'Export project', 'export')}
      ${action('help', 'Help', 'help')}
      <button id="theme" class="theme-toggle" aria-label="Switch to light theme">${themeControlMarkup()}</button>
      ${action('appearance', 'Wallpaper settings', 'menu')}
    </nav>
  </header>
  <main>
    <div id="notice" role="alert" hidden></div>
    <section class="workspace" aria-label="Coding workspace">
      <div id="editor-pane" class="editor-column">
        <div class="toolbar">
          <label class="language-label"><span class="sr-only">Language</span><img id="language-logo" src="./languages/javascript.svg" width="32" height="32" alt="" /><select id="language" aria-label="Programming language">${languages.map(language => `<option value="${language.id}">${language.name}</option>`).join('')}</select></label>
          <div class="run-actions">${action('stop', 'Stop', 'stop', 'stop-button', true)}${action('debug', 'Debug', 'debug', 'debug-button')}${action('run', 'Run code', 'play', 'run-button')}</div>
        </div>
        <div class="filebar"><span class="file-tab"><span id="file-icon">JS</span><span id="filename">main.js</span></span><div class="file-actions">
          ${action('toggle-breakpoint', 'Toggle breakpoint at cursor', 'breakpoint')}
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
        <section id="console-pane" class="output-panel"><div class="panel-heading"><h2>Console</h2><div class="panel-actions">${action('clear', 'Clear console', 'clear')}${action('console-fullscreen', 'Enter console fullscreen', 'expand')}</div></div><div id="console" role="log" aria-label="Program output" aria-live="polite"><span class="console-empty">Output</span></div><div class="output-footer"><span id="run-state" role="status">Ready</span><span id="elapsed"></span></div></section>
        <div id="debug-resizer" class="pane-resizer row-resizer" role="separator" aria-label="Resize console and debugger" aria-orientation="horizontal" aria-controls="console-pane debugger-panel" tabindex="0" hidden></div>
        <details id="debugger-panel" class="debugger-panel"><summary>Debugger</summary>
          <div class="debug-controls">${action('continue', 'Continue', 'continue', '', true)}${action('step', 'Step into', 'step', '', true)}${action('pause', 'Pause', 'pause', '', true)}</div>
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
    <div class="workspace-meta"><span id="save-state" role="status">Saved on this device</span><span id="runtime"></span></div>
  </main>
  <dialog id="help-dialog" aria-labelledby="help-title"><div class="dialog-heading"><h2 id="help-title">Workspace help</h2>${action('close-help', 'Close help', 'close')}</div>
    <p>Ctrl/Cmd + Enter runs your program. Set breakpoints in the left gutter or with F9. Debug offers pause, step into, continue and live variables. JS/TS uses a synchronous ES5 interpreter with source maps; async/await, modules and newer runtime APIs are unsupported. C# uses real .NET with source checkpoints for synchronous console programs; user async, delegates, custom constructors/accessors and virtual/interface methods are unsupported. C/C++ uses the JSCPP educational interpreter for functions, loops, arrays, pointers and basic stdio/iostream; it is not a Clang debugger and does not support STL containers, classes or full C17/C++17. Normal Run is unchanged. Other languages have no qualified debugger.</p>
    <p>JS/TS have semantic IntelliSense. Other languages have snippets and document-word completion. Java is editor-only.</p>
    <p>Format (Shift + Alt + F) uses Prettier for JS/TS/PHP, Ruff for Python, StyLua for Lua, SQL Formatter for SQLite and ClangFormat for C/C++/C#/Java, entirely in a worker on your device. Copy formats the entire document without editing it. Formatting is not compilation or a correctness check. Theme selection updates the editor, all windows and the matching wallpaper. Default (theme) uses DeepSeaFoam / Harbor Daylight. The sun/moon button switches the selected family's dark and light variants.</p>
    <p>PHP 8.2 is a console-style CGI build, not a web server or CLI; read the input panel as a request body with fopen("php://input", "r") and fgets(), not STDIN or php://stdin. Lua 5.4 supports native io.read/write. SQL uses SQLite with a fresh in-memory database per Run and no standard input. SQL shell errors without an exact source line remain in the console.</p>
    <p>Each pane has its own fullscreen control; Escape returns to the workspace. Reported run errors highlight their source lines. Unlocated runtime or infrastructure failures remain in the console; source edits clear stale highlights.</p>
    <p>The navbar hamburger opens wallpaper settings. Brightness affects only the image. Built-in photos are self-hosted; custom files stay on this device, while HTTPS image links contact their host. Wallpaper-only changes never change the theme. Selecting a theme or switching its mode restores its matching background; your custom image remains available in settings. Wallpaper settings/files are separate from project exports.</p>
    <p>Console programs only; no DOM, Node.js, package installation or execution server. Input is supplied before execution, followed by EOF. Runtimes download on demand. Startup: 4 minutes; cumulative active execution: 15 seconds; output: 64,000 characters. Paused inspection does not consume execution time.</p>
    <p>Do not run untrusted code or enter secrets. Browser memory is not a hard per-program quota. Saves belong to this browser/profile, not a cloud backup. Export important work.</p>
    <p>DeepSeaFoam / Harbor Daylight palettes. <a href="https://github.com/Zanark/CompilerOTG" target="_blank" rel="noopener noreferrer">Source and runtime notices</a>.</p>
  </dialog>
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
  editContext: false, roundedSelection: false, glyphMargin: true,
  smoothScrolling: true, tabSize: 4, insertSpaces: true,
  wordBasedSuggestions: 'currentDocument', quickSuggestions: true,
  bracketPairColorization: { enabled: true },
});
const models = new Map<LanguageId, monaco.editor.ITextModel>();
const breakpointDecorations = new Map<LanguageId, string[]>();
let replacingWorkspace = false;
let debugging = false;
let paused = false;
let running = false;
let formattingActive = false;
let runSource: { language: LanguageId; source: string; version: number } | undefined;
const errorDecorations = new Map<LanguageId, string[]>();
function clearErrors(language: LanguageId) {
  const model = models.get(language)!;
  monaco.editor.setModelMarkers(model, 'execution', []);
  errorDecorations.set(language, model.deltaDecorations(errorDecorations.get(language) ?? [], []));
  if (workspace.active === language && element('code-status').textContent?.startsWith('Error at line')) element('code-status').textContent = '';
}
const executionLine = editor.createDecorationsCollection();
for (const language of languages) {
  const model = monaco.editor.createModel(workspace.documents[language.id].source, language.id, monaco.Uri.parse(`file:///${language.file}`));
  models.set(language.id, model);
  model.onDidChangeContent(() => {
    if (replacingWorkspace) return;
    clearErrors(language.id);
    workspace.documents[language.id].source = model.getValue();
    const points = (breakpointDecorations.get(language.id) ?? [])
      .map(id => model.getDecorationRange(id)?.startLineNumber).filter((line): line is number => line !== undefined);
    if (workspace.documents[language.id].breakpoints) workspace.documents[language.id].breakpoints = [...new Set(points)].sort((a, b) => a - b);
    if (workspace.active === language.id) renderBreakpoints();
    scheduleSave();
  });
}
monaco.typescript.typescriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ES2020,
  module: monaco.typescript.ModuleKind.None,
  strict: true, noEmit: true,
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
const supportsDebug = () => languageSupportsDebug(workspace.active);
function decorateBreakpoints(language: LanguageId) {
  const model = models.get(language)!;
  const ids = model.deltaDecorations(breakpointDecorations.get(language) ?? [],
    (workspace.documents[language].breakpoints ?? []).map(line => ({
      range: new monaco.Range(line, 1, line, 1),
      options: {
        glyphMarginClassName: 'breakpoint-glyph', glyphMarginHoverMessage: { value: `Breakpoint · line ${line}` },
        stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      },
    })));
  breakpointDecorations.set(language, ids);
}
function renderBreakpoints() {
  const list = element('breakpoint-list');
  list.replaceChildren();
  for (const line of workspace.documents[workspace.active].breakpoints ?? []) {
    const chip = document.createElement('span');
    chip.className = 'breakpoint-chip';
    const label = document.createElement('span');
    label.textContent = `L${line}`;
    const button = document.createElement('button');
    button.className = 'icon-button';
    button.innerHTML = icon('close');
    button.setAttribute('aria-label', `Remove breakpoint at line ${line}`);
    button.title = `Remove breakpoint at line ${line}`;
    button.disabled = debugging;
    button.onclick = () => toggleBreakpoint(line);
    chip.append(label, button);
    list.append(chip);
  }
}
function toggleBreakpoint(line = editor.getPosition()?.lineNumber) {
  if (!supportsDebug() || debugging || line === undefined) return;
  const document = workspace.documents[workspace.active];
  const points = new Set(document.breakpoints ?? []);
  if (points.has(line)) points.delete(line);
  else {
    if (points.size >= 1000) { warn('A document supports at most 1,000 breakpoints.'); return; }
    points.add(line);
  }
  document.breakpoints = [...points].sort((a, b) => a - b);
  decorateBreakpoints(workspace.active);
  renderBreakpoints();
  element<HTMLDetailsElement>('debugger-panel').open = true;
  save();
}
for (const language of languages) decorateBreakpoints(language.id);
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
const appearance = createAppearance(element<HTMLButtonElement>('theme'));
const paneLayout = createPaneLayout(warn);
const wallpapers = createWallpapers(warn, () => {
  if (!notice.textContent?.startsWith('Wallpaper not changed: ')) return;
  notice.textContent = '';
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
  selector.value = workspace.active;
  const language = languageFor(workspace.active);
  element<HTMLImageElement>('language-logo').src = `./languages/${language.id}.svg`;
  editor.setModel(models.get(workspace.active)!);
  const errors = monaco.editor.getModelMarkers({ resource: models.get(workspace.active)!.uri, owner: 'execution' });
  element('code-status').textContent = errors.length ? `Error at line ${errors[errors.length - 1].startLineNumber}` : '';
  editor.updateOptions({ glyphMargin: supportsDebug() });
  stdin.value = workspace.documents[workspace.active].stdin;
  element('filename').textContent = language.file;
  element('file-icon').textContent = language.short;
  element('completion').textContent = language.completion;
  element('runtime').textContent = language.runtime;
  const unavailable = workspace.active === 'java';
  element<HTMLButtonElement>('run').disabled = unavailable || formattingActive || !element<HTMLButtonElement>('stop').disabled;
  element('run').title = unavailable ? 'Java execution is unavailable; editing and export still work.' : 'Run code on your device';
  element<HTMLButtonElement>('debug').disabled = !supportsDebug() || running || formattingActive;
  element('debug').title = supportsDebug() ? debugDescription(workspace.active) : 'No qualified debugger for this language';
  if (!debugging) element('debug-location').textContent = debugDescription(workspace.active);
  element('debug-example').hidden = workspace.active !== 'cpp';
  element<HTMLButtonElement>('toggle-breakpoint').disabled = !supportsDebug() || debugging;
  element('debugger-panel').hidden = !supportsDebug();
  paneLayout.refresh();
  renderBreakpoints();
  if (element<HTMLButtonElement>('stop').disabled) {
    element('run-state').textContent = unavailable ? 'Java execution unavailable · editor only' : 'Ready';
  }
}
selector.onchange = () => { workspace.active = selector.value as LanguageId; selectLanguage(); save(); };
stdin.oninput = () => { workspace.documents[workspace.active].stdin = stdin.value; scheduleSave(); };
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
const runButton = element<HTMLButtonElement>('run');
const stopButton = element<HTMLButtonElement>('stop');
const consolePanel = element('console');
let outputSize = 0;
let started = 0;
function debugControls() {
  element<HTMLButtonElement>('continue').disabled = !debugging || !paused;
  element<HTMLButtonElement>('step').disabled = !debugging || !paused;
  element<HTMLButtonElement>('pause').disabled = !debugging || paused;
  element<HTMLButtonElement>('debug').disabled = !supportsDebug() || running || formattingActive;
  runButton.disabled = workspace.active === 'java' || running || formattingActive;
  element<HTMLButtonElement>('format').disabled = debugging || formattingActive;
  element<HTMLButtonElement>('copy').disabled = formattingActive;
  element<HTMLButtonElement>('toggle-breakpoint').disabled = !supportsDebug() || debugging;
  element<HTMLButtonElement>('reset').disabled = debugging;
  element<HTMLButtonElement>('debug-example').disabled = running || formattingActive;
  selector.disabled = debugging || formattingActive;
  stdin.readOnly = debugging;
  editor.updateOptions({ readOnly: debugging });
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
    const model = models.get(runSource.language)!;
    if (model.getVersionId() === runSource.version && model.getValue() === runSource.source
      && event.line <= model.getLineCount()) {
      const column = Math.min(event.column, model.getLineMaxColumn(event.line));
      const markers = monaco.editor.getModelMarkers({ resource: model.uri, owner: 'execution' });
      if (markers.length >= 20) return;
      monaco.editor.setModelMarkers(model, 'execution', [...markers, {
        startLineNumber: event.line, startColumn: column, endLineNumber: event.line,
        endColumn: model.getLineMaxColumn(event.line), message: event.message, severity: monaco.MarkerSeverity.Error,
      }]);
      errorDecorations.set(runSource.language, model.deltaDecorations(errorDecorations.get(runSource.language) ?? [],
        monaco.editor.getModelMarkers({ resource: model.uri, owner: 'execution' }).map(marker => ({
          range: new monaco.Range(marker.startLineNumber, 1, marker.startLineNumber, 1),
          options: { isWholeLine: true, className: 'run-error-line', glyphMarginClassName: 'run-error-glyph',
            glyphMarginHoverMessage: { value: marker.message, isTrusted: false } },
        }))));
      if (workspace.active === runSource.language) {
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
  if (running || formattingActive) return;
  if (debug && !supportsDebug()) { warn('No qualified debugger is available for this language.'); return; }
  if (workspace.active === 'java') { warn('Java execution is unavailable. You can edit and export Java documents.'); return; }
  const document = workspace.documents[workspace.active];
  if (document.source.length > MAX_SOURCE) { warn('Source exceeds the 128,000-character limit. Reduce it before running.'); return; }
  save();
  clearErrors(workspace.active);
  runSource = { language: workspace.active, source: document.source, version: models.get(workspace.active)!.getVersionId() };
  running = true;
  debugging = debug;
  paused = false;
  executionLine.clear();
  debugControls();
  if (debug) {
    element<HTMLDetailsElement>('debugger-panel').open = true;
    element('debug-location').textContent = `Starting ${languageFor(workspace.active).name} debugger…`;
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
    language: workspace.active, source: document.source, stdin: document.stdin,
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
  execution.dispose();
  appendOutput('\nExecution stopped.\n', 'stderr');
  finish('Stopped');
};
element('clear').onclick = () => { consolePanel.replaceChildren(); outputSize = 0; };
for (const language of languages) {
  monaco.languages.registerDocumentFormattingEditProvider(language.id, {
    displayName: 'CompilerOTG formatter',
    async provideDocumentFormattingEdits(model, _options, token) {
      if (debugging || formattingActive) throw new Error('Finish the active editor action before formatting.');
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
  if (formattingActive) return;
  const language = languageFor(workspace.active);
  try {
    if (!navigator.clipboard) throw new Error('Clipboard access is unavailable in this browser/context.');
    formattingActive = true;
    debugControls();
    element('code-status').textContent = `Copying ${language.file}…`;
    const formatted = formatDocument(language.id, models.get(language.id)!.getValue());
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
addEventListener('pagehide', () => { clearTimeout(saveTimer); save(); execution.dispose(); });
element('reset').onclick = () => {
  if (confirm(`Replace your ${languageFor(workspace.active).name} code with its starter example?`)) {
    models.get(workspace.active)!.setValue(languageFor(workspace.active).sample);
  }
};
element('debug-example').onclick = () => {
  if (running || formattingActive || workspace.active !== 'cpp') return;
  if (confirm('Replace your C++ code and breakpoints with an educational debugger example? Export important work first.')) {
    workspace.documents.cpp.breakpoints = [];
    decorateBreakpoints('cpp');
    models.get('cpp')!.setValue(cppDebugSample);
  }
};
element('export').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'compilerotg.json';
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
    replacingWorkspace = true;
    for (const language of languages) {
      models.get(language.id)!.setValue(workspace.documents[language.id].source);
      clearErrors(language.id);
    }
    for (const language of languages) decorateBreakpoints(language.id);
    replacingWorkspace = false;
    storageWritable = true;
    notice.hidden = true;
    selectLanguage();
    applyTheme();
    save();
  } catch (error) { warn(`Import failed: ${errorText(error)} Your workspace was not replaced.`); }
  finally { fileInput.value = ''; }
};

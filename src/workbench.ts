import type { editor as MonacoEditor } from 'monaco-editor';
import { languageFor, languages } from './languages.ts';
import { errorText } from './protocol.ts';
import { MAX_SOURCE, parseWorkspace, serializeWorkspace, tabFilename, type Workspace } from './workspace.ts';
import { action } from './icons.ts';
import { createLocalStore } from './local-store.ts';
import { recipes } from './recipes.ts';
import {
  CHECKPOINTS_KEY, EDITOR_SETTINGS_KEY, MAX_CHECKPOINTS, MAX_SOURCE_FILES,
  checkpointLabel, defaultEditorPreferences, parseCheckpoints, parseEditorPreferences,
  parseSourceDocument, serializeCheckpoints, type Checkpoint, type EditorPreferences, type SourceDocument,
} from './workbench-state.ts';

export interface WorkbenchCommand {
  id: string;
  title: string;
  detail: string;
  keywords?: string;
  run: () => void;
  enabled?: () => boolean;
}
interface WorkbenchHost {
  editor: MonacoEditor.IStandaloneCodeEditor;
  getWorkspace: () => Workspace;
  locked: () => boolean;
  addSources: (documents: SourceDocument[]) => void;
  replaceProject: (project: Workspace) => void;
  commands: () => WorkbenchCommand[];
  warn: (message: string) => void;
  clearWarning: (message: string) => void;
}
type Section = 'files' | 'checkpoints' | 'recipes' | 'settings' | 'practice';
export function createWorkbench(host: WorkbenchHost) {
  document.getElementById('app')!.insertAdjacentHTML('beforeend', `
    <dialog id="workbench-dialog" class="workbench-dialog" aria-labelledby="workbench-title">
      <div class="dialog-heading"><div><small class="workbench-kicker">YOUR DEVICE / YOUR WORKSPACE</small><h2 id="workbench-title">Workspace tools</h2></div>${action('close-workbench', 'Close workspace tools', 'close')}</div>
      <button id="open-commands" class="command-launcher"><span>Find a command...</span><kbd>Ctrl/Cmd + Shift + P</kbd></button>
      <nav class="workbench-nav" aria-label="Workbench sections">
        <button data-section="files" aria-controls="workbench-files">Source files</button>
        <button data-section="checkpoints" aria-controls="workbench-checkpoints">Checkpoints</button>
        <button data-section="recipes" aria-controls="workbench-recipes">Recipes</button>
        <button data-section="settings" aria-controls="workbench-settings">Editor settings</button>
        <button data-section="practice" aria-controls="workbench-practice">Practice</button>
      </nav>
      <p id="workbench-status" class="workbench-status" role="status" hidden></p>
      <section id="workbench-practice" hidden><div id="practice-launchers" class="practice-launchers"></div><div class="practice-row practice-tool-pages"><button id="practice-tools-prev" aria-label="Previous practice tools">&lt;</button><span id="practice-tools-page"></span><button id="practice-tools-next" aria-label="Next practice tools">&gt;</button></div></section>
      <section id="workbench-files">
        <h3>Bring your code, not a new account.</h3>
        <p>Open up to 16 UTF-8 source files at once, or drop them on the code editor. Each becomes a named independent tab; existing code is never replaced.</p>
        <div class="source-drop-hint"><strong>.js .ts .py .c .cpp .cs .java .php .lua .sql</strong><span>128,000 characters per file / 2 MB per project</span></div>
        <div class="workbench-actions"><button id="choose-sources">Choose source files</button><button id="import-backup" class="secondary">Import project JSON</button></div>
        <input id="source-files" type="file" accept=".js,.ts,.py,.c,.cpp,.cs,.java,.php,.lua,.sql" multiple hidden />
        <p class="workbench-note">These are independent console programs, not a linked multi-file project. Java remains editor-only. Imports are all-or-nothing; unsupported or oversized files leave every tab unchanged.</p>
      </section>
      <section id="workbench-checkpoints" hidden>
        <h3>A deliberate save point.</h3>
        <p>Save all tabs, language buffers, input and breakpoints before an experiment. Up to six checkpoints, 2 MB total, on this browser/profile only.</p>
        <div class="checkpoint-create"><label for="checkpoint-label">Checkpoint name<input id="checkpoint-label" maxlength="60" placeholder="Before refactoring" /></label><button id="save-checkpoint">Save checkpoint</button></div>
        <label for="checkpoint-list">Saved checkpoints<select id="checkpoint-list"></select></label>
        <label for="checkpoint-document">Source preview<select id="checkpoint-document"></select></label>
        <textarea id="checkpoint-source" aria-label="Checkpoint source preview" readonly spellcheck="false"></textarea>
        <div class="workbench-actions"><button id="restore-checkpoint">Restore project</button><button id="delete-checkpoint" class="secondary">Delete selected</button><button id="clear-checkpoints" class="secondary">Clear history</button></div>
        <p class="workbench-note">Explicit local copies, not encrypted or cloud-backed. Restore replaces the entire project after confirmation and stops any run. Wallpaper and editor-view preferences are separate. Export important work before restoring or clearing browser data.</p>
      </section>
      <section id="workbench-recipes" hidden>
        <h3>Start with something worth exploring.</h3>
        <p>Original small examples open in new tabs. Nothing runs automatically; use normal Run to try them.</p>
        <div class="recipe-filters"><label for="recipe-search">Search recipes<input id="recipe-search" type="search" placeholder="Search a topic or language" /></label><label for="recipe-language">Language<select id="recipe-language"><option value="">All languages</option>${languages.map(language => `<option value="${language.id}">${language.name}</option>`).join('')}</select></label></div>
        <div id="recipe-list" class="recipe-grid"></div>
      </section>
      <section id="workbench-settings" hidden>
        <h3>Make room for your way of reading.</h3>
        <p>Editor settings apply to every tab. Each pane has its own wrapping choice, also available directly in its toolbar. These reading preferences persist separately from project exports; they never rewrite code or output.</p>
        <div class="editor-settings-grid">
          <label for="editor-font-size">Font size <output id="editor-font-size-value"></output><input id="editor-font-size" type="range" min="11" max="24" step="1" /></label>
          <label for="editor-line-numbers">Line numbers<select id="editor-line-numbers"><option value="on">Absolute</option><option value="relative">Relative</option><option value="off">Hidden</option></select></label>
          <label for="editor-word-wrap">Word wrapping<select id="editor-word-wrap"><option value="off">Off</option><option value="on">On</option></select></label>
          <label for="console-word-wrap">Console wrapping<select id="console-word-wrap"><option value="off">Off</option><option value="on">On</option></select></label>
          <label for="debugger-word-wrap">Debugger wrapping<select id="debugger-word-wrap"><option value="off">Off</option><option value="on">On</option></select></label>
          <label for="editor-minimap">Minimap<select id="editor-minimap"><option value="off">Hidden</option><option value="on">Visible</option></select></label>
          <label for="editor-whitespace">Whitespace<select id="editor-whitespace"><option value="off">Selection only</option><option value="on">Show all</option></select></label>
        </div>
        <button id="reset-editor-settings" class="secondary">Reset view settings</button>
      </section>
    </dialog>
    <dialog id="command-dialog" class="command-dialog" aria-label="Workspace command palette">
      <div class="dialog-heading"><h2>Command palette</h2>${action('close-commands', 'Close command palette', 'close')}</div>
      <label class="sr-only" for="command-search">Search workspace commands</label>
      <input id="command-search" type="search" placeholder="Search commands, tabs or themes..." role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="command-results" autocomplete="off" />
      <div id="command-results" role="listbox" aria-label="Workspace commands"></div>
      <p class="command-hint">Up / Down to choose / Enter to apply / Esc to close</p>
    </dialog>
  `);
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const tools = element<HTMLDialogElement>('workbench-dialog');
  const palette = element<HTMLDialogElement>('command-dialog');
  const status = element('workbench-status');
  let lastWarning: string | undefined;
  const report = (message: string, failed = false) => {
    status.textContent = message;
    status.hidden = false;
    status.classList.toggle('failed', failed);
    if (failed) { lastWarning = message; host.warn(message); }
    else if (lastWarning) { host.clearWarning(lastWarning); lastWarning = undefined; }
  };
  function store<T>(key: string, label: string, fallback: T, parse: (text: string) => T, serialize: (value: T) => string) {
    return createLocalStore(key, label, fallback, parse, serialize, report);
  }
  const settings = store(EDITOR_SETTINGS_KEY, 'Editor settings', { ...defaultEditorPreferences }, parseEditorPreferences, JSON.stringify);
  const checkpoints = store<Checkpoint[]>(CHECKPOINTS_KEY, 'Checkpoint history', [], parseCheckpoints, serializeCheckpoints);
  let preferences = settings.value;
  function applyPreferences(next: EditorPreferences) {
    preferences = next;
    host.editor.updateOptions({
      fontSize: next.fontSize, lineHeight: Math.round(next.fontSize * 24 / 14),
      wordWrap: next.wordWrap ? 'on' : 'off', minimap: { enabled: next.minimap },
      renderWhitespace: next.whitespace ? 'all' : 'selection', lineNumbers: next.lineNumbers,
    });
    element<HTMLInputElement>('editor-font-size').value = String(next.fontSize);
    element('editor-font-size-value').textContent = `${next.fontSize}px`;
    element<HTMLSelectElement>('editor-line-numbers').value = next.lineNumbers;
    element<HTMLSelectElement>('editor-word-wrap').value = next.wordWrap ? 'on' : 'off';
    element<HTMLSelectElement>('console-word-wrap').value = next.consoleWordWrap ? 'on' : 'off';
    element<HTMLSelectElement>('debugger-word-wrap').value = next.debuggerWordWrap ? 'on' : 'off';
    element('console').classList.toggle('no-wrap', !next.consoleWordWrap);
    element('debugger-panel').classList.toggle('no-wrap', !next.debuggerWordWrap);
    for (const [pane, enabled] of [['editor', next.wordWrap], ['console', next.consoleWordWrap], ['debugger', next.debuggerWordWrap]] as const) {
      const button = element(`toggle-${pane}-wrap`);
      button.setAttribute('aria-pressed', String(enabled));
      button.title = `Word wrap: ${enabled ? 'on' : 'off'} (${pane})`;
    }
    element<HTMLSelectElement>('editor-minimap').value = next.minimap ? 'on' : 'off';
    element<HTMLSelectElement>('editor-whitespace').value = next.whitespace ? 'on' : 'off';
  }
  applyPreferences(preferences);
  function changePreferences() {
    const next = parseEditorPreferences(JSON.stringify({
      ...preferences, fontSize: Number(element<HTMLInputElement>('editor-font-size').value),
      lineNumbers: element<HTMLSelectElement>('editor-line-numbers').value,
      wordWrap: element<HTMLSelectElement>('editor-word-wrap').value === 'on',
      consoleWordWrap: element<HTMLSelectElement>('console-word-wrap').value === 'on',
      debuggerWordWrap: element<HTMLSelectElement>('debugger-word-wrap').value === 'on',
      minimap: element<HTMLSelectElement>('editor-minimap').value === 'on',
      whitespace: element<HTMLSelectElement>('editor-whitespace').value === 'on',
    }));
    applyPreferences(next);
    if (settings.set(next)) report('Editor settings saved on this device.');
  }
  element('editor-font-size').oninput = changePreferences;
  for (const id of ['editor-line-numbers', 'editor-word-wrap', 'console-word-wrap', 'debugger-word-wrap', 'editor-minimap', 'editor-whitespace']) element(id).onchange = changePreferences;
  for (const pane of ['editor', 'console', 'debugger']) {
    element(`toggle-${pane}-wrap`).onclick = () => {
      const select = element<HTMLSelectElement>(`${pane}-word-wrap`);
      select.value = select.value === 'on' ? 'off' : 'on';
      changePreferences();
    };
  }
  element('reset-editor-settings').onclick = () => {
    if (settings.reset()) { applyPreferences({ ...defaultEditorPreferences }); report('Default editor settings restored.'); }
  };
  function unlocked() {
    if (!host.locked()) return true;
    report('Finish debugging or formatting before changing workspace documents.', true);
    return false;
  }
  const files = element<HTMLInputElement>('source-files');
  let importing = false;
  async function importSources(selected: File[]) {
    if (!selected.length || !unlocked()) return;
    if (importing) { report('A source import is already in progress. Wait for it to finish.', true); return; }
    importing = true;
    const originalWorkspace = host.getWorkspace();
    try {
      if (selected.length > MAX_SOURCE_FILES) throw new Error('Choose at most 16 source files at once.');
      report('Reading source files...');
      const documents = await Promise.all(selected.map(async file => {
        if (file.size > MAX_SOURCE * 4) throw new Error(`"${file.name}" exceeds the source-file size limit.`);
        const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
        return parseSourceDocument(file.name, source);
      }));
      if (host.getWorkspace() !== originalWorkspace) throw new Error('The project changed while files were loading. Choose the files again.');
      if (!unlocked()) return;
      host.addSources(documents);
      report(`Opened ${documents.length} source file${documents.length === 1 ? '' : 's'} in new tabs.`);
      tools.close();
      host.editor.focus();
    } catch (error) { report(`No files opened: ${errorText(error)} Your existing tabs were preserved.`, true); }
    finally { importing = false; }
  }
  element('choose-sources').onclick = () => { if (unlocked()) files.click(); };
  files.onchange = () => {
    const selected = Array.from(files.files ?? []);
    files.value = '';
    void importSources(selected);
  };
  element('import-backup').onclick = () => { tools.close(); element<HTMLButtonElement>('import').click(); };
  const editorPane = element('editor-pane');
  const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files');
  editorPane.addEventListener('dragover', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    editorPane.classList.add('source-drop-active');
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  }, true);
  editorPane.addEventListener('dragleave', event => {
    if (!(event.relatedTarget instanceof Node) || !editorPane.contains(event.relatedTarget)) editorPane.classList.remove('source-drop-active');
  });
  editorPane.addEventListener('drop', event => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    editorPane.classList.remove('source-drop-active');
    void importSources(Array.from(event.dataTransfer?.files ?? []));
  }, true);

  const checkpointList = element<HTMLSelectElement>('checkpoint-list');
  const documentList = element<HTMLSelectElement>('checkpoint-document');
  const selectedCheckpoint = () => checkpoints.value.find(checkpoint => checkpoint.id === checkpointList.value);
  function previewCheckpoint() {
    const project = selectedCheckpoint()?.project;
    const documents = project ? [
      ...project.primaryClosed ? [] : [{ id: 'primary', state: project }],
      ...(project.tabs ?? []).map(tab => ({ id: tab.id, state: tab })),
    ] : [];
    documentList.replaceChildren(...documents.map(({ id, state }, index) => new Option(`${index + 1}. ${tabFilename(state)}`, id)));
    if (project?.activeTab) documentList.value = project.activeTab;
    documentList.disabled = !documents.length;
    const show = () => {
      const tab = documents.find(entry => entry.id === documentList.value)?.state;
      element<HTMLTextAreaElement>('checkpoint-source').value = tab ? tab.documents[tab.active].source : '';
    };
    documentList.onchange = show;
    show();
  }
  function renderCheckpoints(selected = checkpointList.value) {
    checkpointList.replaceChildren(...checkpoints.value.map(checkpoint => new Option(`${checkpoint.label} / ${new Date(checkpoint.createdAt).toLocaleString()}`, checkpoint.id)));
    if (checkpoints.value.some(checkpoint => checkpoint.id === selected)) checkpointList.value = selected;
    if (!checkpoints.value.length) checkpointList.add(new Option('No saved checkpoints', ''));
    checkpointList.disabled = !checkpoints.value.length;
    for (const id of ['restore-checkpoint', 'delete-checkpoint']) element<HTMLButtonElement>(id).disabled = !checkpoints.value.length;
    previewCheckpoint();
  }
  checkpointList.onchange = previewCheckpoint;
  element('save-checkpoint').onclick = () => {
    try {
      if (checkpoints.value.length >= MAX_CHECKPOINTS) throw new Error('Six checkpoints are already saved. Delete one before saving another.');
      const checkpoint: Checkpoint = {
        id: crypto.randomUUID(), label: checkpointLabel(element<HTMLInputElement>('checkpoint-label').value),
        createdAt: new Date().toISOString(), project: parseWorkspace(serializeWorkspace(host.getWorkspace())),
      };
      if (!checkpoints.set([checkpoint, ...checkpoints.value])) return;
      element<HTMLInputElement>('checkpoint-label').value = '';
      renderCheckpoints(checkpoint.id);
      report('Checkpoint saved on this device. Export a project file for a portable backup.');
    } catch (error) { report(`Checkpoint not saved: ${errorText(error)}`, true); }
  };
  element('restore-checkpoint').onclick = () => {
    const checkpoint = selectedCheckpoint();
    if (!checkpoint || !unlocked()) return;
    if (!confirm(`Restore "${checkpoint.label}" and replace every current tab, language buffer, input and breakpoint? Any run will stop. Export important work first.`)) return;
    try {
      host.replaceProject(parseWorkspace(serializeWorkspace(checkpoint.project)));
      report(`Restored "${checkpoint.label}".`);
      tools.close();
      host.editor.focus();
    } catch (error) { report(`Checkpoint restore failed: ${errorText(error)}`, true); }
  };
  element('delete-checkpoint').onclick = () => {
    const checkpoint = selectedCheckpoint();
    if (!checkpoint || !confirm(`Delete checkpoint "${checkpoint.label}"? This cannot be undone.`)) return;
    if (checkpoints.set(checkpoints.value.filter(entry => entry.id !== checkpoint.id))) { renderCheckpoints(); report('Checkpoint deleted. Your current code was not changed.'); }
  };
  element('clear-checkpoints').onclick = () => {
    if (!confirm('Permanently clear all saved checkpoints on this browser/profile? Your current project is not changed.')) return;
    if (checkpoints.reset()) { renderCheckpoints(); report('Checkpoint history cleared.'); }
  };
  renderCheckpoints();

  function renderRecipes() {
    const query = element<HTMLInputElement>('recipe-search').value.trim().toLowerCase();
    const language = element<HTMLSelectElement>('recipe-language').value;
    const list = element('recipe-list');
    list.replaceChildren();
    for (const recipe of recipes) {
      if (language && recipe.language !== language) continue;
      if (query && !`${recipe.title} ${recipe.description} ${languageFor(recipe.language).name}`.toLowerCase().includes(query)) continue;
      const card = document.createElement('article');
      card.className = 'recipe-card';
      const badge = document.createElement('small');
      badge.className = 'recipe-language';
      badge.textContent = languageFor(recipe.language).name;
      const heading = document.createElement('h4');
      heading.textContent = recipe.title;
      const description = document.createElement('p');
      description.textContent = recipe.description;
      const button = document.createElement('button');
      button.textContent = recipe.expected === undefined ? 'Open editor-only example' : 'Open recipe';
      button.setAttribute('aria-label', `Open ${recipe.title}`);
      button.onclick = () => {
        if (!unlocked()) return;
        try {
          host.addSources([{ name: recipe.language === 'java' ? 'Main' : recipe.title, language: recipe.language, source: recipe.source }]);
          tools.close();
          host.editor.focus();
        } catch (error) { report(`Recipe not opened: ${errorText(error)} Your existing tabs were preserved.`, true); }
      };
      card.append(badge, heading, description, button);
      list.append(card);
    }
    if (!list.childElementCount) list.textContent = 'No matching recipes. Try another topic or language.';
  }
  element('recipe-search').oninput = renderRecipes;
  element('recipe-language').onchange = renderRecipes;
  renderRecipes();
  let selectedSection: Section = 'files';
  function selectSection(section: Section) {
    selectedSection = section;
    tools.classList.toggle('practice-hub', section === 'practice');
    for (const id of ['files', 'checkpoints', 'recipes', 'settings', 'practice'] as const) {
      element(`workbench-${id}`).hidden = id !== section;
      tools.querySelector<HTMLButtonElement>(`[data-section="${id}"]`)!.setAttribute('aria-pressed', String(id === section));
    }
  }
  function open(section: Section = 'files') {
    selectSection(section);
    if (!tools.open) tools.showModal();
  }
  for (const button of tools.querySelectorAll<HTMLButtonElement>('[data-section]')) {
    button.onclick = () => open(button.dataset.section as Section);
  }
  element('workbench').onclick = () => open();
  element('workbench').title = 'Workspace tools / Ctrl/Cmd + Shift + P';
  element('close-workbench').onclick = () => tools.close();
  let matches: WorkbenchCommand[] = [];
  let active = 0;
  const search = element<HTMLInputElement>('command-search');
  const results = element('command-results');
  function highlightCommand() {
    for (const [index, result] of Array.from(results.querySelectorAll('[role="option"]')).entries()) result.setAttribute('aria-selected', String(index === active));
    const selected = matches.length ? results.children[active] : undefined;
    if (selected) { search.setAttribute('aria-activedescendant', selected.id); selected.scrollIntoView({ block: 'nearest' }); }
    else search.removeAttribute('aria-activedescendant');
  }
  function executeCommand(index: number) {
    const command = matches[index];
    if (!command) return;
    if (command.enabled && !command.enabled()) { renderCommands(); return; }
    palette.close();
    if (tools.open) tools.close();
    command.run();
  }
  function renderCommands() {
    const sections: [Section, string, string][] = [
      ['files', 'Open source files', 'import UTF-8 upload files'],
      ['checkpoints', 'Project checkpoints', 'history save backup restore snapshots'],
      ['recipes', 'Browse code recipes', 'examples snippets algorithms starters'],
      ['settings', 'Editor view settings', 'font size word wrap minimap whitespace line numbers preferences'],
      ['practice', 'Practice tools', 'tests samples input patterns compare regex'],
    ];
    const commands: WorkbenchCommand[] = [
      ...sections.map(([section, title, keywords]) => ({ id: `tools-${section}`, title, detail: 'Workspace tools', keywords, run: () => open(section) })),
      ...host.commands(),
    ];
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    matches = commands.filter(command => (!command.enabled || command.enabled())
      && terms.every(term => `${command.title} ${command.detail} ${command.keywords ?? ''}`.toLowerCase().includes(term)))
      .sort((a, b) => Number(terms.every(term => b.title.toLowerCase().includes(term))) - Number(terms.every(term => a.title.toLowerCase().includes(term))));
    active = 0;
    results.replaceChildren(...matches.map((command, index) => {
      const button = document.createElement('button');
      button.id = `workspace-command-${index}`;
      button.className = 'command-result';
      button.setAttribute('role', 'option');
      button.setAttribute('aria-label', command.title);
      button.tabIndex = -1;
      const title = document.createElement('span');
      const detail = document.createElement('small');
      title.textContent = command.title;
      detail.textContent = command.detail;
      button.append(title, detail);
      button.onclick = () => executeCommand(index);
      return button;
    }));
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No matching commands.';
      results.append(empty);
    }
    highlightCommand();
  }
  function openCommands() {
    if (tools.open) tools.close();
    const help = document.getElementById('help-dialog');
    if (help instanceof HTMLDialogElement && help.open) help.close();
    const practice = document.getElementById('practice-dialog');
    if (practice instanceof HTMLDialogElement && practice.open) practice.close();
    search.value = '';
    if (!palette.open) palette.showModal();
    renderCommands();
    search.focus();
  }
  search.oninput = renderCommands;
  search.onkeydown = event => {
    if (event.key === 'Escape') { event.preventDefault(); palette.close(); }
    if (event.key === 'Enter') { event.preventDefault(); executeCommand(active); }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
      event.preventDefault();
      active = (active + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
      highlightCommand();
    }
  };
  element('open-commands').onclick = openCommands;
  element('close-commands').onclick = () => palette.close();
  document.addEventListener('keydown', event => {
    if (document.getElementById('tutorial-dialog')?.hasAttribute('open')) return;
    if (!(event.ctrlKey || event.metaKey) || !event.shiftKey || event.key.toLowerCase() !== 'p' || event.repeat) return;
    event.preventDefault();
    event.stopPropagation();
    if (palette.open) palette.close();
    else openCommands();
  }, true);
  return {
    open, openCommands,
    captureSection() { const previous = selectedSection; return () => selectSection(previous); },
  };
}

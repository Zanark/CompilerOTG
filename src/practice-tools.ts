import { action } from './icons.ts';
import { languageFor, type LanguageId } from './languages.ts';
import { errorText, type RunRequest } from './protocol.ts';
import { dsaCatalogue } from './dsa-catalogue.ts';
import { codePages } from './dsa-code-pages.ts';
import { algorithmTrace, generateInput, nativeLiteral, patternQuestions, recommendPattern, type TraceStep } from './practice-models.ts';
import type { RegexResult } from './regex-worker.ts';
import type { WorkbenchCommand } from './workbench.ts';
import { createLocalStore } from './local-store.ts';
import { parseSnippets, serializeSnippets, SNIPPETS_KEY, type DsaCollection, type PersonalSnippet } from './practice-state.ts';
import { comparePracticeOutput, executePractice, parsePracticeCases, summarizePracticeSamples, type PracticeSample } from './practice-execution.ts';

interface PracticeHost {
  language: () => LanguageId;
  acquire: (cancel: () => void) => { request: RunRequest; release: (message: string, failed?: boolean) => void };
  applyInput: (text: string) => void;
  openDsa: (id: string) => void;
  collection: DsaCollection;
  fragment: () => { language: LanguageId; source: string };
  insert: (source: string) => void;
  focusEditor: () => void;
  warn: (message: string) => void;
  clearWarning: (message: string) => void;
}
const tools = [
  ['cases', 'Multi-case verification', 'Run a snapshot of the current program against 1..8 explicit JSON cases. Each needs stdin and expected strings; name is optional. Every case gets a fresh existing browser runtime. Exact stdout comparison is the default; optional normalization changes line endings and trailing whitespace only. Nonzero exits and runtime errors fail. Compilation/startup can be expensive; Cancel closes the owned runtime.'],
  ['benchmark', 'Runtime benchmark', 'Run the current source and stdin through the real browser provider: optional one warmup, then 1..5 measured runs. Min/median/max use observed startup (before Running), active (after Running) and total wall time. Compilation may be in the active phase; these are not pure CPU/algorithm measurements. Cache state, browser load and isolation startup affect results. Failed or incomplete runs have no statistics.'],
  ['generator', 'Seeded input generator', 'Repeatable arrays, matrices, lowercase strings and simple undirected graphs. Output includes size headers; adapt it to your judge. Graphs may be disconnected.'],
  ['literals', 'Native sample literals', 'Validated JSON becomes a native expression for the active language. C/C++ support integer arrays/scalars and ASCII strings; C++ arrays need <vector>. C#/Java support arrays/scalars. SQLite supports scalars. Lua cannot preserve null. Numbers use JavaScript safe-integer precision.'],
  ['trace', 'Algorithm trace explorer', 'An illustration of a shipped algorithm, not a debugger for your program. Binary search needs sorted integers; BFS takes adjacency lists and a source vertex.'],
  ['guide', 'DSA pattern decision guide', 'Choose a goal and its assumptions. Recommendations explain a shipped contract, not a proof that it solves every problem.'],
  ['compare', 'Compare DSA contracts', 'Compare two shipped building blocks, one dimension at a time. Complexity comes from their contracts, not measured speed.'],
  ['regex', 'Regex playground', 'JavaScript regular-expression flavor, regardless of editor language. Add g for all matches. Offsets count UTF-16 code units; unmatched groups show null. A disposable worker is terminated after two seconds; previews and match counts are bounded.'],
  ['snippets', 'Personal snippet shelf', 'Explicitly save the current selection, or the current source if nothing is selected. Up to 20 fragments / 160,000 characters total; 16,000 per fragment. Stored only in this browser/profile, not encrypted or cloud-backed. Insert is one Undo step and never replaces selected text.'],
  ['quick-access', 'DSA quick access', 'Pin blocks using Pin in the DSA library header. Favorites and the 12 most recently opened blocks are stored locally by stable block ID, never by your program contents. Missing language variants remain unavailable.'],
] as const;
type Tool = typeof tools[number][0];
const options = dsaCatalogue.map(entry => `<option value="${entry.id}">${entry.title}</option>`).join('');
const input = (id: string, label: string, value: string, type = 'number') => `<label>${label}<input id="practice-${id}" type="${type}" value="${value}" /></label>`;

export function createPracticeTools(host: PracticeHost) {
  document.getElementById('app')!.insertAdjacentHTML('beforeend', `
    <dialog id="practice-dialog" class="workbench-dialog practice-dialog" aria-labelledby="practice-title">
      <div class="dialog-heading"><h2 id="practice-title">Practice tools</h2>${action('practice-close', 'Close practice tools', 'close')}</div>
      <div class="practice-picker"><select id="practice-tool" aria-label="Practice tool">${tools.map(([id, title]) => `<option value="${id}">${title}</option>`).join('')}</select><button id="practice-help" aria-label="About this practice tool">?</button><small id="practice-language"></small></div>
      <div class="practice-tabs" role="tablist" aria-label="Practice view"><button id="practice-tab-configure" role="tab" aria-selected="true">Configure</button><button id="practice-tab-results" role="tab" aria-selected="false" tabindex="-1">Results</button></div>
      <div id="practice-configure" role="tabpanel" aria-labelledby="practice-tab-configure">
        <section id="practice-panel-cases" class="practice-panel" hidden>
          <label>Stdout comparison<select id="practice-comparison"><option value="exact">Exact</option><option value="final-whitespace">Normalize line endings / trailing whitespace</option></select></label>
          <label for="practice-cases">JSON cases: stdin and expected strings</label><textarea id="practice-cases" spellcheck="false" maxlength="128000">[{"name":"Example","stdin":"","expected":""}]</textarea>
        </section>
        <section id="practice-panel-benchmark" class="practice-panel" hidden>
          <div class="practice-grid">${input('rounds', 'Measured runs (1..5)', '3')}<label>Warmup<select id="practice-warmup"><option value="1">One excluded run</option><option value="0">None</option></select></label></div>
        </section>
        <section id="practice-panel-generator" class="practice-panel">
          <div class="practice-grid">
            <label>Shape<select id="practice-shape"><option value="array">Array</option><option value="sorted">Sorted array</option><option value="duplicates">Duplicate-heavy array</option><option value="matrix">Matrix</option><option value="string">Lowercase string</option><option value="graph">Undirected graph</option></select></label>
            ${input('seed', 'Seed', '42')}${input('count', 'Size / rows / vertices', '10')}
            ${input('minimum', 'Minimum value', '-10')}${input('maximum', 'Maximum value', '10')}
            ${input('columns', 'Matrix columns', '4')}${input('edges', 'Graph edges', '10')}
          </div>
        </section>
        <section id="practice-panel-literals" class="practice-panel" hidden><label for="practice-json">Sample JSON</label><textarea id="practice-json" spellcheck="false" maxlength="16000">[1, 2, 3]</textarea></section>
        <section id="practice-panel-trace" class="practice-panel" hidden>
          <div class="practice-grid"><label>Algorithm<select id="practice-algorithm"><option value="lower-bound">Binary search / lower bound</option><option value="prefix">Prefix sums</option><option value="bfs">Breadth-first search</option></select></label>${input('target', 'Target / source vertex', '2')}</div>
          <label for="practice-trace-data">Integer array / BFS adjacency lists</label><textarea id="practice-trace-data" spellcheck="false" maxlength="16000">[1, 2, 2, 5]</textarea>
        </section>
        <section id="practice-panel-guide" class="practice-panel" hidden><label>Goal<select id="practice-goal">${patternQuestions.map(item => `<option value="${item.id}">${item.title}</option>`).join('')}</select></label><label>Assumption<select id="practice-condition"></select></label></section>
        <section id="practice-panel-compare" class="practice-panel" hidden>
          <label>First building block<select id="practice-first">${options}</select></label><label>Second building block<select id="practice-second">${options}</select></label>
          <label>Compare<select id="practice-dimension"><option value="contract">Input and output</option><option value="complexity">Time and memory</option><option value="pitfalls">Pitfalls</option><option value="cue">When to use it</option><option value="availability">Active-language availability</option></select></label>
          <div class="practice-row"><button id="practice-open-first">Open first block</button><button id="practice-open-second">Open second block</button></div>
        </section>
        <section id="practice-panel-regex" class="practice-panel" hidden>
          <div class="practice-grid">${input('pattern', 'Pattern (no / delimiters)', '(\\w+)', 'text')}${input('flags', 'JavaScript flags', 'g', 'text')}</div>
          <label for="practice-regex-text">Test text</label><textarea id="practice-regex-text" spellcheck="false" maxlength="8192">hello world</textarea>
        </section>
        <section id="practice-panel-snippets" class="practice-panel" hidden>
          <label>New snippet name<input id="practice-snippet-name" maxlength="60" placeholder="Useful loop" /></label>
          <button id="practice-snippet-save">Save selection / current source</button>
          <label>Find saved fragment<input id="practice-snippet-search" type="search" placeholder="Name or language" /></label>
          <label>Saved fragments<select id="practice-snippet-list"></select></label>
          <div class="practice-row"><button id="practice-snippet-insert">Insert fragment</button><button id="practice-snippet-delete">Delete selected</button><button id="practice-snippet-clear" class="secondary">Reset shelf</button></div>
        </section>
        <section id="practice-panel-quick-access" class="practice-panel" hidden>
          <label>Collection<select id="practice-collection"><option value="favorites">Favorites</option><option value="recent">Recently opened</option></select></label>
          <label>Building block<select id="practice-collection-list"></select></label>
          <div class="practice-row"><button id="practice-collection-open">Open block</button><button id="practice-collection-pin">Toggle pin</button><button id="practice-collection-clear" class="secondary">Reset collection</button></div>
        </section>
        <button id="practice-run">Generate</button>
      </div>
      <div id="practice-results" role="tabpanel" aria-labelledby="practice-tab-results" hidden>
        <div id="practice-trace-controls" class="practice-row" hidden><button id="practice-step-first" aria-label="First trace step">|&lt;</button><button id="practice-step-prev" aria-label="Previous trace step">&lt;</button><span id="practice-step-label"></span><button id="practice-step-next" aria-label="Next trace step">&gt;</button><button id="practice-step-last" aria-label="Last trace step">&gt;|</button></div>
        <textarea id="practice-output" aria-label="Practice result" readonly spellcheck="false" wrap="soft"></textarea>
        <div class="practice-row"><button id="practice-page-prev" aria-label="Previous result page">&lt;</button><span id="practice-page"></span><button id="practice-page-next" aria-label="Next result page">&gt;</button><button id="practice-copy">Copy complete result</button><button id="practice-use" hidden>Use as stdin</button><button id="practice-open-dsa" hidden>Open building block</button></div>
      </div>
      <div class="practice-row"><span id="practice-status" role="status"></span><button id="practice-cancel" hidden>Cancel</button></div>
      <aside id="practice-explanation" popover aria-label="Practice tool help"><div class="dialog-heading"><h3>About this tool</h3>${action('practice-help-close', 'Close practice tool help', 'close')}</div><p id="practice-help-text"></p></aside>
    </dialog>
  `);
  const element = <T extends HTMLElement>(id: string) => document.getElementById(`practice-${id}`) as T;
  const dialog = element<HTMLDialogElement>('dialog');
  const picker = element<HTMLSelectElement>('tool');
  let selected: Tool = 'generator', busy = false, output = '', page = 0, ranges: [number, number][] = [[0, 0]];
  let steps: TraceStep[] = [], step = 0, recommended = '';
  let worker: Worker | undefined, timer: ReturnType<typeof setTimeout> | undefined, lastWarning: string | undefined;
  let activeRun: { controller: AbortController; release: (message: string, failed?: boolean) => void } | undefined;
  const value = (id: string) => element<HTMLInputElement>(id).value;
  const number = (id: string) => {
    if (element<HTMLInputElement>(id).disabled) return 0;
    if (!value(id).trim()) throw new Error('Fill every applicable numeric setting.');
    return Number(value(id));
  };
  function report(message: string, failed = false) {
    element('status').textContent = message;
    element('status').title = message;
    element('status').classList.toggle('failed', failed);
    if (failed) { lastWarning = message; host.warn(message); }
    else if (message && lastWarning) { host.clearWarning(lastWarning); lastWarning = undefined; }
  }
  const snippets = createLocalStore<PersonalSnippet[]>(SNIPPETS_KEY, 'Personal snippets', [], parseSnippets, serializeSnippets, report);
  const selectedSnippet = () => snippets.value.find(item => item.id === value('snippet-list'));
  function renderSnippets(id = value('snippet-list')) {
    const list = element<HTMLSelectElement>('snippet-list');
    const query = value('snippet-search').trim().toLowerCase();
    const matches = snippets.value.filter(item => `${item.name} ${languageFor(item.language).name}`.toLowerCase().includes(query));
    list.replaceChildren(...matches.map(item => new Option(`${item.name} / ${languageFor(item.language).name}`, item.id)));
    if (matches.some(item => item.id === id)) list.value = id;
    if (!matches.length) list.add(new Option(snippets.value.length ? 'No matching snippets' : 'No saved snippets', ''));
    for (const action of ['snippet-insert', 'snippet-delete']) element<HTMLButtonElement>(action).disabled = !matches.length;
  }
  element('snippet-search').oninput = () => renderSnippets();
  function renderCollection() {
    const list = element<HTMLSelectElement>('collection-list'), previous = list.value;
    const ids = value('collection') === 'recent' ? host.collection.value.recent : host.collection.value.favorites;
    list.replaceChildren(...ids.map(id => new Option(dsaCatalogue.find(item => item.id === id)!.title, id)));
    if (ids.includes(previous)) list.value = previous;
    if (!ids.length) list.add(new Option('No entries. Pin a block in the DSA library.', ''));
    for (const action of ['collection-open', 'collection-pin']) element<HTMLButtonElement>(action).disabled = !ids.length;
  }
  renderSnippets(); renderCollection();
  host.collection.subscribe(renderCollection);
  element('collection').onchange = renderCollection;
  element('snippet-save').onclick = () => {
    try {
      const fragment = host.fragment(), name = value('snippet-name').trim(), id = crypto.randomUUID();
      if (!snippets.set([...snippets.value, { id, name, ...fragment }])) return;
      element<HTMLInputElement>('snippet-search').value = '';
      renderSnippets(id); report('Fragment saved on this browser/profile only.');
    } catch (error) { report(`Fragment not saved: ${errorText(error)}`, true); }
  };
  element('snippet-insert').onclick = () => {
    try {
      const snippet = selectedSnippet();
      if (!snippet || snippet.language !== host.language()) throw new Error('Choose a fragment matching the current editor language.');
      host.insert(snippet.source); dialog.close(); host.focusEditor();
    } catch (error) { report(`Fragment not inserted: ${errorText(error)}`, true); }
  };
  element('snippet-delete').onclick = () => {
    const snippet = selectedSnippet();
    if (!snippet || !confirm(`Permanently delete fragment "${snippet.name}"? Current code is unchanged.`)) return;
    if (snippets.set(snippets.value.filter(item => item.id !== snippet.id))) { renderSnippets(); report('Fragment deleted; current code is unchanged.'); }
  };
  element('snippet-clear').onclick = () => {
    if (confirm('Permanently reset all saved snippets on this browser/profile? Current code is unchanged.') && snippets.reset()) { renderSnippets(); report('Snippet shelf reset.'); }
  };
  element('collection-open').onclick = () => {
    const id = value('collection-list');
    if (id) { dialog.close(); host.openDsa(id); }
  };
  element('collection-pin').onclick = () => {
    const id = value('collection-list');
    if (id && host.collection.toggle(id)) { renderCollection(); report('Pin preference saved.'); }
  };
  element('collection-clear').onclick = () => {
    if (confirm('Reset DSA favorites and recent block IDs? Your code and snippets are unchanged.') && host.collection.reset()) report('DSA collection reset.');
  };
  for (const which of ['first', 'second']) element(`open-${which}`).onclick = () => { dialog.close(); host.openDsa(value(which)); };
  function show(view: 'configure' | 'results', focus = false) {
    for (const id of ['configure', 'results'] as const) {
      element(id).hidden = id !== view;
      element(`tab-${id}`).setAttribute('aria-selected', String(id === view));
      element(`tab-${id}`).tabIndex = id === view ? 0 : -1;
    }
    if (focus) element(`tab-${view}`).focus();
    if (view === 'results') renderOutput();
  }
  for (const view of ['configure', 'results'] as const) {
    element(`tab-${view}`).onclick = () => show(view);
    element(`tab-${view}`).onkeydown = event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      show(event.key === 'Home' ? 'configure' : event.key === 'End' ? 'results' : view === 'configure' ? 'results' : 'configure', true);
    };
  }
  function renderOutput() {
    const textarea = element<HTMLTextAreaElement>('output');
    if (textarea.hidden || !textarea.clientWidth) return;
    const css = getComputedStyle(textarea);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) { report('Result pagination is unavailable: canvas text measurement failed.', true); return; }
    context.font = css.font;
    const columns = Math.max(1, Math.floor((textarea.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 12) / context.measureText('M').width));
    const rows = Math.max(1, Math.floor((textarea.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)) / parseFloat(css.lineHeight)) - 1);
    ranges = codePages(output, columns, rows);
    page = Math.min(page, ranges.length - 1);
    textarea.value = output.slice(...ranges[page]);
    element('page').textContent = `${page + 1} / ${ranges.length}`;
    element<HTMLButtonElement>('page-prev').disabled = page === 0;
    element<HTMLButtonElement>('page-next').disabled = page >= ranges.length - 1;
    element<HTMLButtonElement>('copy').disabled = !output;
    element('use').hidden = selected !== 'generator' || !output;
    element('open-dsa').hidden = !['guide', 'quick-access'].includes(selected) || !recommended;
    element('trace-controls').hidden = selected !== 'trace' || !steps.length;
  }
  new ResizeObserver(renderOutput).observe(element('output'));
  element('page-prev').onclick = () => { page--; renderOutput(); };
  element('page-next').onclick = () => { page++; renderOutput(); };
  function result(text: string) {
    output = text; page = 0;
    show('results');
  }
  function traceStep(index: number) {
    step = index;
    const current = steps[step];
    element('step-label').textContent = `${step + 1} / ${steps.length}`;
    for (const id of ['step-first', 'step-prev']) element<HTMLButtonElement>(id).disabled = step === 0;
    for (const id of ['step-next', 'step-last']) element<HTMLButtonElement>(id).disabled = step === steps.length - 1;
    result(`${current.explanation}\n\n${JSON.stringify(current.state, null, 2)}`);
  }
  element('step-first').onclick = () => traceStep(0);
  element('step-prev').onclick = () => traceStep(step - 1);
  element('step-next').onclick = () => traceStep(step + 1);
  element('step-last').onclick = () => traceStep(steps.length - 1);
  function conditions() {
    const question = patternQuestions.find(item => item.id === value('goal'))!;
    element<HTMLSelectElement>('condition').replaceChildren(...question.choices.map(choice => new Option(choice.title, choice.id)));
  }
  element('goal').onchange = conditions; conditions();
  element<HTMLSelectElement>('second').value = 'set';
  function shape() {
    const kind = value('shape');
    for (const id of ['minimum', 'maximum']) element<HTMLInputElement>(id).disabled = kind === 'string' || kind === 'graph';
    element<HTMLInputElement>('columns').disabled = kind !== 'matrix';
    element<HTMLInputElement>('edges').disabled = kind !== 'graph';
  }
  element('shape').onchange = shape; shape();
  element('algorithm').onchange = () => { element<HTMLInputElement>('target').disabled = value('algorithm') === 'prefix'; };
  function setBusy(next: boolean) {
    busy = next;
    picker.disabled = next;
    element<HTMLButtonElement>('run').disabled = next || (['cases', 'benchmark'].includes(selected) && host.language() === 'java');
    element('cancel').hidden = !next;
  }
  function cancel() {
    const operation = activeRun;
    activeRun = undefined;
    operation?.controller.abort();
    operation?.release('Practice cancelled');
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    worker?.terminate(); worker = undefined;
    if (busy) report('Cancelled. No program was changed.');
    setBusy(false);
  }
  element('cancel').onclick = cancel;
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancel();
    if (element('explanation').matches(':popover-open')) element('explanation').hidePopover();
  });
  addEventListener('pagehide', cancel);
  element('close').onclick = () => dialog.close();
  function regex() {
    const request = { pattern: value('pattern'), flags: value('flags'), text: value('regex-text') };
    if (request.pattern.length > 256 || request.text.length > 8192 || request.flags.length > 8) throw new Error('Pattern limit: 256; flags: 8; input: 8,192 characters.');
    const current = new Worker(new URL('./regex-worker.ts', import.meta.url), { type: 'module' });
    worker = current; setBusy(true); report('Matching in an isolated worker...');
    const stop = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; current.terminate(); worker = undefined; setBusy(false); };
    current.onmessage = (event: MessageEvent<RegexResult>) => {
      if (worker !== current) return;
      stop();
      if ('error' in event.data) { report(`Regex failed: ${event.data.error}`, true); return; }
      result(JSON.stringify(event.data.matches, null, 2));
      report(`${event.data.matches.length} match(es).${event.data.truncated ? ' Preview truncated by match/group/text limits.' : ''}`);
    };
    current.onerror = () => { if (worker !== current) return; stop(); report('Regex worker failed to load or execute.', true); };
    timer = setTimeout(() => { stop(); report('Regex timed out after two seconds. Worker terminated; simplify the pattern or shorten the input.', true); }, 2000);
    current.postMessage(request);
  }
  async function runExecution(kind: 'cases' | 'benchmark') {
    let operation: typeof activeRun, completion = 'Practice cancelled', failed = false;
    try {
      const cases = kind === 'cases' ? parsePracticeCases(value('cases')) : [];
      const comparison = value('comparison');
      if (comparison !== 'exact' && comparison !== 'final-whitespace') throw new Error('Choose a supported stdout comparison.');
      const rounds = kind === 'benchmark' ? number('rounds') : 0, warmup = kind === 'benchmark' ? number('warmup') : 0;
      if (kind === 'benchmark' && (!Number.isInteger(rounds) || rounds < 1 || rounds > 5 || ![0, 1].includes(warmup))) throw new Error('Choose 1..5 measured runs and zero or one warmup.');
      const lease = host.acquire(cancel);
      operation = { controller: new AbortController(), release: lease.release };
      activeRun = operation;
      const owned = operation;
      setBusy(true); result('');
      const execute = (stdin: string, phase: string) => executePractice({ ...lease.request, stdin }, owned.controller.signal, text => {
        if (activeRun === owned) report(`${phase}: ${text}`);
      });
      if (kind === 'cases') {
        const results: { name: string; stdin: string; expected: string; passed: boolean; actual: PracticeSample }[] = [];
        for (const [index, item] of cases.entries()) {
          report(`Case ${index + 1} / ${cases.length}: ${item.name}`);
          const actual = await execute(item.stdin, `Case ${index + 1} / ${cases.length}`);
          if (activeRun !== owned) return;
          results.push({ ...item, passed: !actual.error && actual.exitCode === 0 && comparePracticeOutput(actual.stdout, item.expected, comparison), actual });
          result(JSON.stringify({ comparison, cases: results }, null, 2));
          if (actual.error) break;
        }
        const passed = results.filter(item => item.passed).length;
        failed = passed !== cases.length;
        completion = `${passed} / ${cases.length} passed${results.length < cases.length ? '; batch stopped after runtime failure' : ''}`;
        report(completion, failed);
      } else {
        const samples: PracticeSample[] = [];
        for (let index = 0; index < rounds + warmup; index++) {
          const phase = index < warmup ? 'Warmup (excluded)' : `Measured run ${index - warmup + 1} / ${rounds}`;
          report(phase);
          const sample = await execute(lease.request.stdin, phase);
          if (activeRun !== owned) return;
          if (sample.error || sample.exitCode !== 0 || sample.activeMs === undefined) {
            result(JSON.stringify({ phase, failure: sample }, null, 2));
            completion = 'Benchmark failed'; failed = true;
            report(`${completion}: ${sample.error || (sample.exitCode !== 0 ? `exit code ${sample.exitCode}` : 'No Running event; timing is incomplete.')}`, true);
            return;
          }
          if (index >= warmup) samples.push(sample);
        }
        result(JSON.stringify({
          timing: 'Observed wall milliseconds. Startup: before Running; active: after Running, possibly including compilation. Not pure CPU/algorithm time.',
          warmupRunsExcluded: warmup, measuredRuns: rounds, summary: summarizePracticeSamples(samples), runs: samples,
        }, null, 2));
        completion = 'Benchmark complete'; report(`${completion}: ${rounds} measured run(s), ${warmup} warmup excluded.`);
      }
    } catch (error) {
      if (operation && activeRun !== operation) return;
      completion = kind === 'cases' ? 'Verification failed' : 'Benchmark failed'; failed = true;
      result(JSON.stringify({ error: errorText(error) }, null, 2)); report(`${completion}: ${errorText(error)}`, true);
    } finally {
      operation?.release(completion, failed);
      if (operation && activeRun === operation) { activeRun = undefined; setBusy(false); }
    }
  }
  function run() {
    if (busy) return;
    output = ''; page = 0; recommended = '';
    if (selected === 'trace') steps = [];
    try {
      if (selected === 'cases' || selected === 'benchmark') {
        void runExecution(selected);
      } else if (selected === 'generator') {
        const kind = value('shape');
        if (!['array', 'sorted', 'duplicates', 'matrix', 'string', 'graph'].includes(kind)) throw new Error('Choose a supported shape.');
        result(generateInput({
          kind: kind as 'array' | 'sorted' | 'duplicates' | 'matrix' | 'string' | 'graph',
          seed: number('seed'), count: number('count'), min: number('minimum'), max: number('maximum'),
          columns: number('columns'), edges: number('edges'),
        }));
        report('Generated locally. Size headers are included; adjust for your problem.');
      } else if (selected === 'literals') {
        result(nativeLiteral(value('json'), host.language())); report(`Expression for ${languageFor(host.language()).name}. See ? for supported shapes and required includes.`);
      } else if (selected === 'trace') {
        steps = algorithmTrace(value('algorithm'), value('trace-data'), number('target'));
        traceStep(0); report('Use the step buttons to inspect the actual state changes.');
      } else if (selected === 'guide') {
        const answer = recommendPattern(value('goal'), value('condition'));
        recommended = answer.pattern;
        const entry = dsaCatalogue.find(item => item.id === recommended);
        result(`${answer.reason}${entry ? `\n\n${entry.title}\n${entry.contract}\n\n${entry.complexity}\n\n${entry.variants[host.language()] ? 'Helper available in the active language.' : 'No helper in the active language; open Learn for the contract.'}` : ''}`);
        report(entry ? 'Check the contract and assumptions before inserting a helper.' : 'No matching shipped helper for these assumptions.');
      } else if (selected === 'compare') {
        const dimension = value('dimension');
        if (!['contract', 'complexity', 'pitfalls', 'cue', 'availability'].includes(dimension)) throw new Error('Choose a supported comparison.');
        const entries = [value('first'), value('second')].map(id => {
          const entry = dsaCatalogue.find(item => item.id === id);
          if (!entry) throw new Error('Choose two shipped building blocks.');
          return entry;
        });
        if (entries[0] === entries[1]) throw new Error('Choose two different building blocks.');
        result(entries.map(entry => `${entry.title}\n\n${dimension === 'availability' ? (entry.variants[host.language()] ? `Native helper available for ${languageFor(host.language()).name}${host.language() === 'java' ? ' (editor-only)' : ''}.` : 'No helper is shipped for the active language.') : entry[dimension as 'contract' | 'complexity' | 'pitfalls' | 'cue']}`).join('\n\n--------------------\n\n'));
        report('Canonical contracts, not measured performance.');
      } else if (selected === 'snippets') {
        const snippet = selectedSnippet();
        if (!snippet) throw new Error('Save or choose a fragment first.');
        result(snippet.source); report(`${snippet.name} / ${languageFor(snippet.language).name}. Copy includes the complete fragment.`);
      } else if (selected === 'quick-access') {
        const entry = dsaCatalogue.find(item => item.id === value('collection-list'));
        if (!entry) throw new Error('Pin a library block or open one to start a recent collection.');
        recommended = entry.id;
        result(`${entry.title}\n\n${entry.contract}\n\n${entry.pitfalls}`);
        report(entry.variants[host.language()] ? 'Helper available in the active language.' : 'No helper in the active language; Learn remains available.');
      } else regex();
    } catch (error) { report(errorText(error), true); }
  }
  element('run').onclick = run;
  element('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(output); report('Complete result copied, including pages not currently visible.'); }
    catch (error) { report(`Copy failed: ${errorText(error)}`, true); }
  };
  element('use').onclick = () => {
    try { host.applyInput(output); report('Applied to standard input. Your program was not changed.'); }
    catch (error) { report(`Input was not changed: ${errorText(error)}`, true); }
  };
  element('open-dsa').onclick = () => { dialog.close(); host.openDsa(recommended); };
  element('help').onclick = () => {
    const help = tools.find(([id]) => id === selected)![2];
    element('help-text').textContent = help;
    element('explanation').togglePopover();
  };
  element('help-close').onclick = () => element('explanation').hidePopover();
  function select(id: Tool) {
    if (element('explanation').matches(':popover-open')) element('explanation').hidePopover();
    selected = id; picker.value = id;
    for (const [name, , help] of tools) {
      element(`panel-${name}`).hidden = name !== selected;
      if (name === selected) element('help').title = help;
    }
    output = ''; page = 0; recommended = ''; steps = [];
    element('language').textContent = languageFor(host.language()).name;
    element('run').textContent = id === 'cases' ? 'Verify cases' : id === 'benchmark' ? 'Benchmark' : id === 'generator' ? 'Generate' : id === 'literals' ? 'Convert' : id === 'trace' ? 'Build trace' : id === 'guide' ? 'Find a pattern' : id === 'compare' ? 'Compare' : id === 'regex' ? 'Test regex' : 'Preview';
    setBusy(false);
    report(['cases', 'benchmark'].includes(id) && host.language() === 'java' ? 'Java is editor-only; no qualified execution provider.' : ''); show('configure');
  }
  picker.onchange = () => {
    const tool = tools.find(([id]) => id === picker.value);
    if (tool) select(tool[0]);
  };
  function open(id: Tool = selected) {
    if (busy) cancel();
    const workbench = document.getElementById('workbench-dialog') as HTMLDialogElement;
    if (workbench.open) workbench.close();
    select(id);
    if (!dialog.open) dialog.showModal();
  }
  const launchers = document.getElementById('practice-launchers')!;
  for (const [id, title, help] of tools) {
    const button = document.createElement('button');
    button.textContent = title; button.title = help; button.onclick = () => open(id);
    launchers.append(button);
  }
  let toolsPage = 0;
  function renderLaunchers() {
    const perPage = innerWidth <= 560 ? (innerHeight < 560 ? 2 : 4) : innerHeight < 560 ? 4 : 6;
    const pages = Math.ceil(tools.length / perPage);
    toolsPage = Math.min(toolsPage, pages - 1);
    for (const [index, button] of [...launchers.children].entries()) (button as HTMLElement).hidden = index < toolsPage * perPage || index >= (toolsPage + 1) * perPage;
    document.getElementById('practice-tools-page')!.textContent = `${toolsPage + 1} / ${pages}`;
    (document.getElementById('practice-tools-prev') as HTMLButtonElement).disabled = toolsPage === 0;
    (document.getElementById('practice-tools-next') as HTMLButtonElement).disabled = toolsPage === pages - 1;
  }
  document.getElementById('practice-tools-prev')!.onclick = () => { toolsPage--; renderLaunchers(); };
  document.getElementById('practice-tools-next')!.onclick = () => { toolsPage++; renderLaunchers(); };
  window.addEventListener('resize', renderLaunchers);
  renderLaunchers();
  return {
    open,
    commands: (): WorkbenchCommand[] => tools.map(([id, title, help]) => ({ id: `practice-${id}`, title, detail: 'Practice tools', keywords: help, run: () => open(id) })),
  };
}

import { dsaCatalogue, dsaReadingMap } from './dsa-catalogue.ts';
import { dsaVariant } from './dsa-variants.ts';
import { dsaRoadmap, dsaSimple } from './dsa-roadmap.ts';
import { codePages } from './dsa-code-pages.ts';
import { languageConcept, languageConceptText } from './dsa-language-concepts.ts';
import { languageFor, type LanguageId } from './languages.ts';
import { errorText } from './protocol.ts';
import { MAX_SOURCE } from './workspace.ts';
import { action } from './icons.ts';
import type { DsaCollection } from './practice-state.ts';

interface DsaHost {
  showLibrary: () => void;
  selection: () => { language: LanguageId; filename: string; hasDocument: boolean };
  locked: () => boolean;
  insert: (source: string, marker: string) => void;
  openExample: (language: LanguageId, name: string, source: string) => void;
  warn: (message: string) => void;
  collection: DsaCollection;
}
type View = 'browse' | 'helper' | 'example' | 'learn';
export function createDsaWorkbench(host: DsaHost) {
  const main = document.querySelector('main')!;
  main.insertAdjacentHTML('afterbegin', `
    <aside id="dsa-panel" aria-labelledby="dsa-heading" hidden>
      <div class="dsa-heading"><h2 id="dsa-heading">DSA library</h2>${action('dsa-close', 'Close DSA workbench', 'close')}</div>
      <p id="dsa-target" class="dsa-target"></p>
      <div class="dsa-tabs" role="tablist" aria-label="DSA views">
        ${(['browse', 'helper', 'example', 'learn'] as const).map(view => `<button role="tab" id="dsa-tab-${view}" aria-controls="dsa-view-${view}" aria-selected="${view === 'browse'}" tabindex="${view === 'browse' ? 0 : -1}">${view[0].toUpperCase() + view.slice(1)}</button>`).join('')}
      </div>
      <section id="dsa-view-browse" role="tabpanel" aria-labelledby="dsa-tab-browse">
        <div class="dsa-search-row"><input id="dsa-search" aria-label="Find a building block" type="search" placeholder="Find a building block..." /><button id="dsa-filters-toggle" popovertarget="dsa-filters" title="Filter by roadmap stage, topic and language">Filters</button></div>
        <div id="dsa-filters" popover>
          <div class="dialog-heading"><h3>Roadmap filters</h3>${action('dsa-filters-close', 'Close roadmap filters', 'close')}</div>
          <label for="dsa-stage">Stage</label><select id="dsa-stage"><option value="">All roadmap stages</option></select>
          <label for="dsa-category">Topic</label><select id="dsa-category"><option value="">All topics</option></select>
          <label class="dsa-checkbox"><input id="dsa-ready" type="checkbox" checked /> Ready in this language</label>
        </div>
        <div id="dsa-results" aria-label="DSA building blocks"></div>
        <div class="dsa-pagination">${action('dsa-prev', 'Previous building blocks', 'continue')}<span id="dsa-count" role="status"></span>${action('dsa-next', 'Next building blocks', 'continue')}</div>
      </section>
      <section id="dsa-detail" aria-label="Selected DSA">
        <div class="dsa-selection"><h3 id="dsa-title"></h3>${action('dsa-pin', 'Pin building block', 'pin', 'dsa-help')}<button id="dsa-simple" class="dsa-help" aria-label="What does this block do?" popovertarget="dsa-explanation">?</button></div>
        <div id="dsa-explanation" popover role="tooltip"></div>
        <section id="dsa-view-helper" role="tabpanel" aria-labelledby="dsa-tab-helper" hidden>
          <label class="sr-only" for="dsa-helper">Reusable helper</label><textarea id="dsa-helper" readonly spellcheck="false" wrap="soft"></textarea>
          <div class="dsa-pagination">${action('dsa-helper-prev', 'Previous helper page', 'continue')}<span id="dsa-helper-page"></span>${action('dsa-helper-next', 'Next helper page', 'continue')}</div>
          <div class="dsa-actions"><button id="dsa-insert" title="Insert the complete helper at the cursor. Existing selected text is preserved.">Insert helper</button>${action('dsa-copy', 'Copy complete helper', 'copy')}</div>
        </section>
        <section id="dsa-view-example" role="tabpanel" aria-labelledby="dsa-tab-example" hidden>
          <label class="sr-only" for="dsa-example">Editable example</label><textarea id="dsa-example" spellcheck="false" wrap="soft"></textarea>
          <div class="dsa-pagination">${action('dsa-example-prev', 'Previous example page', 'continue')}<span id="dsa-example-page"></span>${action('dsa-example-next', 'Next example page', 'continue')}</div>
          <div class="dsa-actions"><button id="dsa-open-example">Open example</button>${action('dsa-reset', 'Reset example', 'reset')}</div>
        </section>
        <section id="dsa-view-learn" role="tabpanel" aria-labelledby="dsa-tab-learn" hidden>
          <select id="dsa-lesson" aria-label="Block explanation">
            <option value="simple">Simply put</option><option value="contract">Input and output</option>
            <option value="complexity">Time and memory</option><option value="pitfalls">Watch out</option>
            <option value="language">Language behavior</option>
            <option value="placement">Where to place it</option><option value="output">Example output</option>
            <option value="roadmap">Roadmap and references</option>
          </select>
          <div id="dsa-lesson-text"></div>
          <div class="dsa-pagination">${action('dsa-lesson-prev', 'Previous explanation page', 'continue')}<span id="dsa-lesson-page"></span>${action('dsa-lesson-next', 'Next explanation page', 'continue')}</div>
        </section>
      </section>
      <div id="dsa-status" role="status" hidden><span></span>${action('dsa-dismiss', 'Dismiss library notification', 'close')}</div>
    </aside>
  `);
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const panel = element('dsa-panel');
  const search = element<HTMLInputElement>('dsa-search');
  const stage = element<HTMLSelectElement>('dsa-stage');
  const category = element<HTMLSelectElement>('dsa-category');
  const ready = element<HTMLInputElement>('dsa-ready');
  const trigger = element<HTMLButtonElement>('dsa');
  const detail = element('dsa-detail');
  const helper = element<HTMLTextAreaElement>('dsa-helper');
  const example = element<HTMLTextAreaElement>('dsa-example');
  const lesson = element<HTMLSelectElement>('dsa-lesson');
  const explanation = element('dsa-explanation');
  const filters = element('dsa-filters');
  const drafts = new Map<string, string>();
  const pages = { helper: 0, example: 0, lesson: 0 };
  const ranges = { helper: [[0, 0]], example: [[0, 0]] } as Record<'helper' | 'example', [number, number][]>;
  let selected = 'frequency', key = '', resultPage = 0, perPage = 5;
  let language: LanguageId = host.selection().language;
  let view: View = 'browse';
  const entry = () => dsaCatalogue.find(item => item.id === selected);
  const variant = () => dsaVariant(selected, language);
  const report = (message: string, failed = false) => {
    if (failed) { host.warn(message); return; }
    const status = element('dsa-status');
    status.hidden = false;
    status.querySelector('span')!.textContent = message;
  };
  element('dsa-dismiss').onclick = () => {
    element('dsa-status').hidden = true;
    element(`dsa-tab-${view}`).focus({ preventScroll: true });
  };
  for (const value of dsaRoadmap) stage.add(new Option(value.title, value.id));
  function topics() {
    category.replaceChildren(new Option('All topics', ''));
    for (const phase of dsaRoadmap.filter(item => !stage.value || item.id === stage.value)) {
      const group = document.createElement('optgroup'); group.label = phase.title;
      for (const topic of phase.topics) {
        group.append(new Option(`${topic.section ? `${String(topic.section).padStart(2, '0')}. ` : ''}${topic.title}${topic.patterns.length ? '' : ' (reference)'}`, topic.id));
      }
      category.append(group);
    }
  }
  topics();
  element('dsa-filters-close').onclick = () => { filters.hidePopover(); element('dsa-filters-toggle').focus({ preventScroll: true }); };
  function show(next: View, focus = false) {
    view = next;
    for (const name of ['browse', 'helper', 'example', 'learn'] as const) {
      const tab = element(`dsa-tab-${name}`);
      tab.setAttribute('aria-selected', String(name === view));
      tab.tabIndex = name === view ? 0 : -1;
      element(`dsa-view-${name}`).hidden = name !== view;
    }
    detail.hidden = view === 'browse';
    panel.dataset.view = view;
    if (explanation.matches(':popover-open')) explanation.hidePopover();
    if (filters.matches(':popover-open')) filters.hidePopover();
    if (focus) element(`dsa-tab-${view}`).focus({ preventScroll: true });
    measure();
    requestAnimationFrame(measure);
  }
  for (const name of ['browse', 'helper', 'example', 'learn'] as const) {
    const tab = element(`dsa-tab-${name}`);
    tab.onclick = () => show(name);
    tab.onkeydown = event => {
      const tabs: View[] = ['browse', 'helper', 'example', 'learn'];
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 3 : (tabs.indexOf(view) + (event.key === 'ArrowRight' ? 1 : 3)) % 4;
      show(tabs[next], true);
    };
  }
  function codeValue(kind: 'helper' | 'example') {
    return kind === 'helper' ? variant()?.helper ?? '' : drafts.get(key) ?? variant()?.example ?? '';
  }
  function renderCode(kind: 'helper' | 'example') {
    const field = kind === 'helper' ? helper : example;
    if (!field.clientHeight) return;
    const style = getComputedStyle(field);
    const canvas = document.createElement('canvas').getContext('2d')!;
    canvas.font = style.font;
    const columns = Math.max(4, Math.floor((field.clientWidth - 26) / canvas.measureText('M').width) - 1);
    const rows = Math.max(1, Math.floor((field.clientHeight - 24) / parseFloat(style.lineHeight)) - 1);
    ranges[kind] = codePages(codeValue(kind), columns, rows);
    pages[kind] = Math.min(pages[kind], ranges[kind].length - 1);
    const [start, end] = ranges[kind][pages[kind]];
    const value = codeValue(kind).slice(start, end);
    if (field.value !== value) field.value = value;
    element(`dsa-${kind}-page`).textContent = `${pages[kind] + 1} / ${ranges[kind].length}`;
    element<HTMLButtonElement>(`dsa-${kind}-prev`).disabled = pages[kind] === 0;
    element<HTMLButtonElement>(`dsa-${kind}-next`).disabled = pages[kind] === ranges[kind].length - 1;
  }
  example.oninput = () => {
    const source = codeValue('example');
    const [start, end] = ranges.example[pages.example];
    const next = source.slice(0, start) + example.value + source.slice(end);
    if (next.length > MAX_SOURCE) {
      report('Example not changed: the complete draft exceeds 128,000 characters.', true);
      renderCode('example'); return;
    }
    const cursor = start + example.selectionStart;
    drafts.set(key, next);
    renderCode('example');
    pages.example = Math.max(0, ranges.example.findIndex(([, end]) => cursor <= end));
    renderCode('example');
    const position = Math.min(cursor - ranges.example[pages.example][0], example.value.length);
    example.setSelectionRange(position, position);
  };
  for (const kind of ['helper', 'example'] as const) {
    element(`dsa-${kind}-prev`).onclick = () => { pages[kind]--; renderCode(kind); };
    element(`dsa-${kind}-next`).onclick = () => { pages[kind]++; renderCode(kind); };
  }
  const placement = () => [
    'Adding the helper defines a tool; it does not run your program. Call it with your own inputs. Open example creates a separate console program, not a judge-ready submission.',
    'Insertion preserves selected text and does not rewrite imports. Put C/C++ helpers at file scope, C# classes outside Main, Java classes outside public Main, Python/Lua definitions before use, and PHP inside <?php.',
    language === 'sql' ? 'SQLite uses relational queries, not procedural containers. Prefix rows omit the leading zero. The fixed window uses k = 2; query cost depends on the plan.'
      : language === 'lua' ? 'Lua tables are one-based; lower-bound returns a zero-based offset. Prefix offset i is stored at table[i+1].'
        : language === 'c' ? 'C needs explicit lengths and caller-owned buffers. Prefix output needs n+1 writable elements.'
          : 'Check input bounds, integer widths and scope. Normal Run is supported; debugger subsets may not support these helpers.',
    'Duplicate marked inserts are blocked. Undo with Ctrl/Cmd + Z. Drafts stay in this page only: open a tab or copy before leaving.',
  ];
  function renderLesson() {
    const item = entry();
    const text = element('dsa-lesson-text');
    text.replaceChildren();
    text.classList.toggle('language-lesson', lesson.value === 'language' && !!item);
    if (lesson.value === 'language' && item) {
      const concept = languageConcept(selected, language);
      const source = languageConceptText(selected, item.title, language, !!variant());
      const field = document.createElement('textarea');
      field.id = 'dsa-language-text'; field.readOnly = true; field.spellcheck = false;
      field.setAttribute('aria-label', 'Language behavior explanation');
      const actions = document.createElement('div'); actions.className = 'dsa-language-actions';
      const reference = document.createElement('a');
      reference.href = concept.reference; reference.target = '_blank'; reference.rel = 'noopener noreferrer';
      reference.textContent = 'Language reference'; reference.title = concept.reference;
      actions.append(reference);
      actions.insertAdjacentHTML('beforeend', action('dsa-language-copy', 'Copy complete language example', 'copy'));
      text.append(field, actions);
      const style = getComputedStyle(field), canvas = document.createElement('canvas').getContext('2d')!;
      canvas.font = style.font;
      const columns = Math.max(4, Math.floor((field.clientWidth - 26) / canvas.measureText('M').width) - 1);
      const rows = Math.max(1, Math.floor((field.clientHeight - 24) / parseFloat(style.lineHeight)) - 1);
      const slices = codePages(source, columns, rows);
      pages.lesson = Math.min(pages.lesson, slices.length - 1);
      const [start, end] = slices[pages.lesson]; field.value = source.slice(start, end);
      lessonPagination(slices.length);
      element('dsa-language-copy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(concept.source);
          report('Complete language example copied. Nothing ran or changed in your tabs.');
        } catch (error) { report(`Copy failed: ${errorText(error)} Select the example text manually.`, true); }
      };
      return;
    }
    let paragraphs: string[] = [];
    if (lesson.value === 'roadmap') {
      const matches = dsaRoadmap.flatMap(phase => phase.topics.filter(topic => topic.patterns.includes(selected)).map(topic => `${phase.title} / ${topic.title}`));
      paragraphs = [...matches, 'Roadmap order is preserved, including the HashMap start. Divide & Conquer is integrated into Phase 5 here because the phase appendix omits it. Reference topics do not imply shipped helpers or mastery.'];
    } else if (item) {
      paragraphs = lesson.value === 'simple' ? [dsaSimple[item.id], 'Insert defines the tool. Call it to use it; nothing runs just by placing it.']
        : lesson.value === 'placement' ? placement()
          : lesson.value === 'output' ? [variant() ? `Original example output: ${variant()!.expected}` : 'No example is shipped in this language.', 'This baseline is not recomputed after edits.']
            : [item[lesson.value as 'contract' | 'complexity' | 'pitfalls']];
    }
    const count = Math.max(1, paragraphs.length);
    pages.lesson = Math.min(pages.lesson, count - 1);
    const paragraph = document.createElement('p'); paragraph.textContent = paragraphs[pages.lesson] ?? 'Select a building block in Browse.';
    text.append(paragraph);
    if (lesson.value === 'roadmap') {
      const reference = document.createElement('a');
      reference.href = item?.reference ?? 'https://cp-algorithms.com/navigation.html';
      reference.target = '_blank'; reference.rel = 'noopener noreferrer'; reference.textContent = 'Read the underlying idea';
      text.append(reference);
      const map = document.createElement('a'); map.href = dsaReadingMap[0].url;
      map.target = '_blank'; map.rel = 'noopener noreferrer'; map.textContent = 'Wider reference map';
      text.append(map);
    }
    lessonPagination(count);
  }
  function lessonPagination(count: number) {
    element('dsa-lesson-page').textContent = `${pages.lesson + 1} / ${count}`;
    element<HTMLButtonElement>('dsa-lesson-prev').disabled = pages.lesson === 0;
    element<HTMLButtonElement>('dsa-lesson-next').disabled = pages.lesson === count - 1;
  }
  lesson.onchange = () => { pages.lesson = 0; renderLesson(); };
  element('dsa-lesson-prev').onclick = () => { pages.lesson--; renderLesson(); };
  element('dsa-lesson-next').onclick = () => { pages.lesson++; renderLesson(); };
  element('dsa-simple').title = 'Plain-language explanation. Click or focus, then press Enter.';
  explanation.addEventListener('beforetoggle', event => {
    if ((event as ToggleEvent).newState !== 'open') return;
    const rect = element('dsa-simple').getBoundingClientRect();
    explanation.style.left = `${Math.max(8, Math.min(rect.right - 288, innerWidth - 304))}px`;
    explanation.style.top = `${Math.max(8, Math.min(rect.bottom + 8, innerHeight - 200))}px`;
  });
  function render() {
    const selection = host.selection();
    language = selection.language;
    const name = languageFor(language).name;
    element('dsa-target').textContent = `${name} / ${selection.hasDocument ? selection.filename : 'No active tab'}${language === 'java' ? ' / Editor only' : ''}`;
    const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const chosen = dsaRoadmap.filter(phase => !stage.value || phase.id === stage.value).flatMap(phase => phase.topics).filter(topic => !category.value || topic.id === category.value);
    const included = new Set(chosen.flatMap(topic => topic.patterns));
    const activeFilters = !!(stage.value || category.value || !ready.checked);
    element('dsa-filters-toggle').setAttribute('aria-label', activeFilters ? 'Filters (active)' : 'Filters');
    element('dsa-filters-toggle').textContent = activeFilters ? 'Filters *' : 'Filters';
    element('dsa-filters-toggle').title = `${stage.selectedOptions[0].textContent} / ${category.selectedOptions[0].textContent}. ${ready.checked ? 'Ready in this language' : 'All language references'}`;
    const results = dsaCatalogue.filter(item =>
      ((!stage.value && !category.value) || included.has(item.id)) &&
      (!ready.checked || item.variants[language]) &&
      query.every(word => `${item.title} ${item.cue} ${item.category} ${item.id} ${item.contract}`.toLowerCase().includes(word)));
    if (!results.some(item => item.id === selected)) selected = results[0]?.id ?? '';
    const nextKey = `${language}:${selected}`;
    if (key !== nextKey) {
      key = nextKey; pages.helper = pages.example = pages.lesson = 0;
      element('dsa-status').hidden = true;
      if (explanation.matches(':popover-open')) explanation.hidePopover();
    }
    const count = Math.max(1, Math.ceil(results.length / perPage));
    resultPage = Math.min(resultPage, count - 1);
    element('dsa-count').textContent = `${results.length} blocks · ${resultPage + 1} / ${count}`;
    element<HTMLButtonElement>('dsa-prev').disabled = resultPage === 0;
    element<HTMLButtonElement>('dsa-next').disabled = resultPage === count - 1;
    const list = element('dsa-results'); list.replaceChildren();
    for (const item of results.slice(resultPage * perPage, (resultPage + 1) * perPage)) {
      const button = document.createElement('button'); button.className = 'dsa-card';
      button.setAttribute('aria-pressed', String(item.id === selected));
      button.textContent = item.title; button.title = `${dsaSimple[item.id]}${item.variants[language] ? '' : ' No helper in this language.'}`;
      button.onclick = () => { selected = item.id; host.collection.visit(item.id); render(); show(item.variants[language] ? 'helper' : 'learn', true); };
      list.append(button);
    }
    if (!results.length) {
      const empty = document.createElement('p');
      empty.textContent = chosen.length === 1 && !chosen[0].patterns.length
        ? 'Reference topic. No helper is shipped yet.'
        : 'No matching blocks. Try fewer words or show all language references.';
      list.append(empty);
    }
    const item = entry();
    const pin = element<HTMLButtonElement>('dsa-pin'), pinned = !!item && host.collection.pinned(item.id);
    pin.disabled = !item;
    pin.setAttribute('aria-pressed', String(pinned));
    pin.setAttribute('aria-label', pinned ? 'Unpin building block' : 'Pin building block');
    pin.title = pinned ? 'Unpin this block from Practice / DSA quick access' : 'Pin this block for Practice / DSA quick access';
    element('dsa-title').textContent = item?.title ?? 'No block selected';
    explanation.textContent = item ? `${dsaSimple[item.id]} Insert defines the tool; call it to use it.` : 'Select a block in Browse.';
    const available = !!variant();
    for (const kind of ['helper', 'example'] as const) {
      element(`dsa-tab-${kind}`).title = available ? `${kind === 'helper' ? 'Reusable helper' : 'Editable example'} (paged, full code is preserved)` : `No ${name} helper is shipped`;
    }
    helper.placeholder = example.placeholder = `No ${name} helper is shipped. Choose another block or read Learn.`;
    element<HTMLButtonElement>('dsa-insert').disabled = !available || host.locked() || !selection.hasDocument;
    element<HTMLButtonElement>('dsa-copy').disabled = !available;
    element<HTMLButtonElement>('dsa-open-example').disabled = !available || host.locked();
    element('dsa-open-example').textContent = language === 'java' ? 'Open editor-only example' : 'Open example';
    element('dsa-open-example').title = 'Open the complete draft in a new tab. Existing programs are preserved; nothing runs automatically.';
    element<HTMLButtonElement>('dsa-reset').disabled = !available;
    example.readOnly = !available;
    renderLesson();
    if (view === 'helper' || view === 'example') renderCode(view);
  }
  element('dsa-insert').onclick = () => {
    try {
      const active = host.selection(), native = variant();
      if (!native || active.language !== language || !active.hasDocument || host.locked()) throw new Error('Choose an editable tab and finish execution/debugging/formatting first.');
      const marker = `${language === 'python' ? '#' : language === 'lua' || language === 'sql' ? '--' : '//'} cotg-dsa:${selected}`;
      host.insert(`${marker}\n${native.helper}`, marker);
      report('Helper inserted. Call it to use it; Undo restores your code.');
    } catch (error) { report(`Helper not inserted: ${errorText(error)}`, true); }
  };
  element('dsa-copy').onclick = async () => {
    try {
      const native = variant();
      if (!native) throw new Error('No helper is available in this language.');
      await navigator.clipboard.writeText(native.helper); report('Complete helper copied.');
    } catch (error) { report(`Copy failed: ${errorText(error)} Open Helper to select the code manually.`, true); }
  };
  element('dsa-open-example').onclick = () => {
    try {
      if (!variant() || host.locked() || host.selection().language !== language) throw new Error('Finish execution/debugging/formatting first; the active language must still match.');
      const source = codeValue('example');
      if (!source.trim() || source.length > MAX_SOURCE) throw new Error('Example must contain 1..128,000 characters.');
      host.openExample(language, `dsa-${selected}`, source);
      report('Example opened. Nothing ran automatically.');
    } catch (error) { report(`Example not opened: ${errorText(error)}`, true); }
  };
  element('dsa-reset').onclick = () => {
    if (drafts.has(key) && !confirm('Discard edits to this DSA example draft? Your code tabs will not change.')) return;
    drafts.delete(key); pages.example = 0; renderCode('example'); report('Original example restored.');
  };
  element('dsa-prev').onclick = () => { resultPage--; render(); };
  element('dsa-next').onclick = () => { resultPage++; render(); };
  function measure() {
    if (panel.hidden) return;
    if (view === 'browse') {
      const height = element('dsa-results').clientHeight;
      const next = Math.max(1, Math.floor((height + 6) / 42));
      if (next !== perPage) { perPage = next; render(); }
    } else if (view === 'helper' || view === 'example') renderCode(view);
    else if (view === 'learn' && lesson.value === 'language') renderLesson();
  }
  new ResizeObserver(measure).observe(panel);
  function toggle(open: boolean, visit = true) {
    panel.hidden = !open; main.classList.toggle('dsa-open', open);
    document.body.classList.toggle('has-dsa', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) { host.showLibrary(); render(); if (visit && entry()) host.collection.visit(selected); show(view); (view === 'browse' ? search : element(`dsa-tab-${view}`)).focus({ preventScroll: true }); }
    else {
      if (filters.matches(':popover-open')) filters.hidePopover();
      if (explanation.matches(':popover-open')) explanation.hidePopover();
      trigger.focus({ preventScroll: true });
    }
    window.dispatchEvent(new Event('resize'));
  }
  trigger.setAttribute('aria-controls', 'dsa-panel'); trigger.setAttribute('aria-expanded', 'false');
  trigger.onclick = () => toggle(panel.hidden);
  element('dsa-close').onclick = () => toggle(false);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !explanation.matches(':popover-open') && !filters.matches(':popover-open')) { event.preventDefault(); event.stopPropagation(); toggle(false); }
  });
  search.oninput = category.onchange = ready.onchange = () => { resultPage = 0; render(); };
  stage.onchange = () => { topics(); resultPage = 0; render(); };
  element('dsa-pin').onclick = () => { if (entry()) host.collection.toggle(selected); };
  host.collection.subscribe(() => { if (!panel.hidden) render(); });
  return {
    preview: (open: boolean) => toggle(open, false),
    refresh: () => { if (!panel.hidden) render(); },
    openPattern(id: string) {
      if (!dsaCatalogue.some(item => item.id === id)) throw new Error('Unknown building block.');
      search.value = stage.value = ''; topics(); category.value = '';
      ready.checked = false; selected = id; resultPage = 0;
      toggle(true); show(variant() ? 'helper' : 'learn');
    },
  };
}

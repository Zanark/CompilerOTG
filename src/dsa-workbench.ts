import { dsaCatalogue, dsaReadingMap } from './dsa-catalogue.ts';
import { dsaVariant } from './dsa-variants.ts';
import { languageFor, type LanguageId } from './languages.ts';
import { errorText } from './protocol.ts';
import { MAX_SOURCE } from './workspace.ts';

interface DsaHost {
  selection: () => { language: LanguageId; filename: string; hasDocument: boolean };
  locked: () => boolean;
  insert: (source: string, marker: string) => void;
  openExample: (language: LanguageId, name: string, source: string) => void;
  warn: (message: string) => void;
}
export function createDsaWorkbench(host: DsaHost) {
  const main = document.querySelector('main')!;
  main.insertAdjacentHTML('afterbegin', `
    <aside id="dsa-panel" aria-labelledby="dsa-heading" hidden>
      <div class="dsa-heading"><div><small>RECOGNIZE / CONNECT / SOLVE</small><h2 id="dsa-heading">DSA workbench</h2></div><button id="dsa-close" aria-label="Close DSA workbench">×</button></div>
      <p class="dsa-intro">Choose the black box. Keep the reasoning.</p>
      <p id="dsa-target" class="dsa-target"></p>
      <div class="dsa-body">
        <div class="dsa-browser">
          <label for="dsa-search">Find a building block<input id="dsa-search" type="search" placeholder="hash map, shortest path, duplicates..." /></label>
          <label for="dsa-category">Family<select id="dsa-category"><option value="">All families</option></select></label>
          <label class="dsa-checkbox"><input id="dsa-ready" type="checkbox" checked /> Ready in this language</label>
          <p id="dsa-count" role="status"></p>
          <div id="dsa-results" aria-label="DSA building blocks"></div>
          <details class="dsa-roadmap"><summary>Explore the wider DSA map</summary><p>Reading references, not shipped plugins. No finite catalogue covers every algorithm.</p><div id="dsa-reading"></div></details>
        </div>
        <section id="dsa-detail" aria-label="Selected DSA"></section>
      </div>
      <p id="dsa-status" role="status" hidden></p>
    </aside>
  `);
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const panel = element('dsa-panel');
  const search = element<HTMLInputElement>('dsa-search');
  const category = element<HTMLSelectElement>('dsa-category');
  const ready = element<HTMLInputElement>('dsa-ready');
  const trigger = element<HTMLButtonElement>('dsa');
  const drafts = new Map<string, string>();
  let selected = 'frequency';
  let language: LanguageId = host.selection().language;
  let detailKey = '';
  const report = (message: string, failed = false) => {
    const status = element('dsa-status');
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle('failed', failed);
    if (failed) host.warn(message);
  };
  for (const value of [...new Set(dsaCatalogue.map(entry => entry.category))]) category.add(new Option(value, value));
  for (const topic of dsaReadingMap) {
    const item = document.createElement('p');
    const link = document.createElement('a');
    link.href = topic.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = topic.title;
    item.append(link, document.createElement('br'), topic.topics);
    element('dsa-reading').append(item);
  }
  function render() {
    const selection = host.selection();
    language = selection.language;
    const name = languageFor(language).name;
    element('dsa-target').textContent = `${name} / ${selection.hasDocument ? selection.filename : 'No active tab'}${language === 'java' ? ' / Editor only' : ''}`;
    const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const results = dsaCatalogue.filter(entry =>
      (!category.value || entry.category === category.value) &&
      (!ready.checked || entry.variants[language]) &&
      query.every(word => `${entry.title} ${entry.cue} ${entry.category} ${entry.id} ${entry.contract}`.toLowerCase().includes(word)));
    if (!results.some(entry => entry.id === selected)) selected = results[0]?.id ?? '';
    element('dsa-count').textContent = `${results.length} results / ${dsaCatalogue.filter(entry => entry.variants[language]).length} ready in ${name}`;
    const list = element('dsa-results');
    list.replaceChildren();
    for (const entry of results) {
      const button = document.createElement('button');
      button.className = 'dsa-card';
      button.setAttribute('aria-pressed', String(entry.id === selected));
      const title = document.createElement('strong'); title.textContent = entry.title;
      const cue = document.createElement('span'); cue.textContent = entry.cue;
      const badge = document.createElement('small'); badge.textContent = `${entry.category} / ${entry.variants[language] ? (language === 'java' ? 'Editor-only template' : 'Ready') : 'Reference only in this language'}`;
      button.append(title, cue, badge);
      button.onclick = () => { selected = entry.id; render(); };
      list.append(button);
    }
    if (!results.length) list.textContent = 'No matching building blocks. Try fewer words or show all language references.';
    const key = `${language}:${selected}`;
    const entry = dsaCatalogue.find(item => item.id === selected);
    const detail = element('dsa-detail');
    if (detailKey !== key) {
      detailKey = key;
      detail.replaceChildren();
      if (entry) {
        const title = document.createElement('h3'); title.textContent = entry.title; detail.append(title);
        for (const [heading, text] of [
          ['Recognize it', entry.cue], ['Input → output contract', entry.contract],
          ['Cost', entry.complexity], ['Before you plug it in', entry.pitfalls],
        ]) {
          const label = document.createElement('h4'); label.textContent = heading;
          const paragraph = document.createElement('p'); paragraph.textContent = text; detail.append(label, paragraph);
        }
        const variant = dsaVariant(selected, language);
        if (variant) {
          const native = document.createElement('p'); native.className = 'dsa-note';
          native.textContent = language === 'sql'
            ? 'SQLite relational equivalent: edit the VALUES input and query. This is not a procedural container; query cost depends on indexes/plans. Prefix rows omit the procedural leading-zero sentinel; the fixed window here has k = 2.'
            : language === 'lua'
              ? 'Lua tables are one-based; lower-bound returns a zero-based offset deliberately. Prefix offset i is stored at table[i+1]. All snippets are standalone console building blocks.'
              : language === 'c'
                ? 'C requires explicit lengths and caller-owned buffers. Prefix output needs n+1 writable elements. This is not a generic memory-safe container library.'
                : 'Original standalone building block, no package downloads. Review input bounds, integer widths and scope for your problem. Normal Run is the execution path; debugger subsets may not support these helpers.';
          detail.append(native);
          const helperLabel = document.createElement('label'); helperLabel.htmlFor = 'dsa-helper'; helperLabel.textContent = '1 / Reusable helper';
          const helper = document.createElement('textarea'); helper.id = 'dsa-helper'; helper.readOnly = true; helper.spellcheck = false; helper.value = variant.helper;
          const actions = document.createElement('div'); actions.className = 'dsa-actions';
          const insert = document.createElement('button'); insert.id = 'dsa-insert'; insert.textContent = 'Insert helper at cursor';
          const copy = document.createElement('button'); copy.textContent = 'Copy helper';
          insert.onclick = () => {
            try {
              const active = host.selection();
              if (active.language !== language || !active.hasDocument || host.locked()) throw new Error('Choose an editable tab and finish execution/debugging/formatting first.');
              const marker = `${language === 'python' ? '#' : language === 'lua' || language === 'sql' ? '--' : '//'} cotg-dsa:${entry.id}`;
              host.insert(`${marker}\n${variant.helper}`, marker);
              report('Helper inserted as one undoable edit. Place declarations/imports at the correct scope and connect the example call; no program ran.');
            } catch (error) { report(`Helper not inserted: ${errorText(error)}`, true); }
          };
          copy.onclick = async () => {
            try { await navigator.clipboard.writeText(variant.helper); report('Helper copied. No tab changed.'); }
            catch (error) { report(`Copy failed: ${errorText(error)} Select the helper text and copy manually.`, true); }
          };
          actions.append(insert, copy);
          const scope = document.createElement('p'); scope.className = 'dsa-note';
          scope.textContent = 'Insertion never replaces a selection or rewrites imports. Put C/C++ helpers at file scope, C# helper classes outside Main, Java helper classes outside public Main, Python/Lua definitions before use, and PHP inside <?php. Duplicate marked inserts are blocked. Undo with Ctrl/Cmd + Z.';
          const exampleLabel = document.createElement('label'); exampleLabel.htmlFor = 'dsa-example'; exampleLabel.textContent = '2 / Feed your values into this runnable example';
          const example = document.createElement('textarea'); example.id = 'dsa-example'; example.spellcheck = false; example.maxLength = MAX_SOURCE; example.value = drafts.get(key) ?? variant.example;
          example.oninput = () => { drafts.set(key, example.value); };
          const exampleActions = document.createElement('div'); exampleActions.className = 'dsa-actions';
          const open = document.createElement('button'); open.id = 'dsa-open-example'; open.textContent = language === 'java' ? 'Open editor-only example' : 'Open example in new tab';
          open.onclick = () => {
            try {
              if (host.locked() || host.selection().language !== language) throw new Error('Finish execution/debugging/formatting first; the active language must still match.');
              const source = example.value;
              if (!source.trim() || source.length > MAX_SOURCE) throw new Error('Example must contain 1..128,000 characters.');
              host.openExample(language, `dsa-${entry.id}`, source);
              report('Example opened in a new tab; existing programs are preserved. Nothing ran automatically.');
            } catch (error) { report(`Example not opened: ${errorText(error)}`, true); }
          };
          const reset = document.createElement('button'); reset.textContent = 'Reset example';
          reset.onclick = () => {
            if (example.value !== variant.example && !confirm('Discard edits to this DSA example draft? Your code tabs will not change.')) return;
            drafts.delete(key); example.value = variant.example; report('Original example restored; code tabs unchanged.');
          };
          exampleActions.append(open, reset);
          const expected = document.createElement('p'); expected.className = 'dsa-note'; expected.textContent = `Original example output: ${variant.expected}. This baseline is not recomputed after edits. Drafts stay in this page only: open a tab or copy before leaving.`;
          detail.append(helperLabel, helper, actions, scope, exampleLabel, example, exampleActions, expected);
        } else {
          const unavailable = document.createElement('p'); unavailable.className = 'dsa-note';
          unavailable.textContent = `No ${name} helper is shipped for this entry. The contract is a reading reference only; another language is never inserted as a substitute.`;
          detail.append(unavailable);
        }
        const refs = document.createElement('p');
        const reference = document.createElement('a'); reference.href = entry.reference; reference.target = '_blank'; reference.rel = 'noopener noreferrer'; reference.textContent = 'Read the underlying idea ↗';
        refs.append(reference); detail.append(refs);
        const related = document.createElement('div'); related.className = 'dsa-related';
        for (const id of entry.related) {
          const target = dsaCatalogue.find(item => item.id === id);
          if (!target) continue;
          const button = document.createElement('button'); button.textContent = target.title;
          button.onclick = () => { search.value = ''; category.value = ''; ready.checked = false; selected = id; render(); };
          related.append(button);
        }
        detail.append(related);
      }
    }
    const insert = document.getElementById('dsa-insert') as HTMLButtonElement | null;
    if (insert) insert.disabled = host.locked() || !selection.hasDocument;
    const open = document.getElementById('dsa-open-example') as HTMLButtonElement | null;
    if (open) open.disabled = host.locked();
  }
  function toggle(open: boolean) {
    panel.hidden = !open; main.classList.toggle('dsa-open', open);
    document.body.classList.toggle('has-dsa', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) { render(); search.focus(); } else trigger.focus();
    window.dispatchEvent(new Event('resize'));
  }
  trigger.setAttribute('aria-controls', 'dsa-panel'); trigger.setAttribute('aria-expanded', 'false');
  trigger.onclick = () => toggle(panel.hidden);
  element('dsa-close').onclick = () => toggle(false);
  panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); toggle(false); } });
  search.oninput = category.onchange = ready.onchange = () => render();
  return { refresh: () => { if (!panel.hidden) render(); } };
}

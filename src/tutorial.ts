import { action } from './icons.ts';
import { errorText } from './protocol.ts';
import type { PracticeTool } from './practice-tools.ts';

interface TutorialStep {
  chapter: string;
  title: string;
  text: string;
  target: string;
  view?: 'editor' | 'input' | 'console' | 'library';
  tool?: PracticeTool;
}
const step = (chapter: string, title: string, text: string, target: string, view?: TutorialStep['view']): TutorialStep =>
  ({ chapter, title, text, target, view });
const practice = (chapter: string, tool: PracticeTool, title: string, text: string): TutorialStep =>
  ({ chapter, tool, title, text, target: `[data-practice-tool="${tool}"]` });
export const tutorialSteps: TutorialStep[] = [
  step('Start here', 'Your code stays yours', 'This is a read-only tour of the real controls. Nothing runs, inserts code or changes your settings. Next and Back move through steps; More continues an explanation. The chapter menu jumps ahead. Close or Escape leaves anytime. Replay from Help or search Guided tutorial in the command palette.', '#help'),
  step('Write and copy', 'Choose a language', 'Use this selector for the active tab. Nine languages run locally in your browser; Java is editor-only. Each language keeps its own source buffer. Runtimes download when you actually run, not during this tour.', '#language', 'editor'),
  step('Write and copy', 'Independent programs, not linked files', 'The plus button creates a separate code tab. Tabs retain their own language, source, input and breakpoints. Switching tabs does not link programs together. Name a tab with F2 or Rename; closing edited code asks for confirmation.', '#new-tab', 'editor'),
  step('Write and copy', 'Read suggestions while typing', 'Type in the editor and use Ctrl + Space for suggestions. JavaScript and TypeScript have semantic IntelliSense; other languages offer snippets and document words. Suggestions are editing help, not proof your program is correct.', '#editor', 'editor'),
  step('Write and copy', 'Format without guessing', 'Format rewrites the active document using its language formatter. Shift + Alt + F does the same. It does not compile or test your solution. Keep source you want to preserve before deliberately formatting it.', '#format', 'editor'),
  step('Write and copy', 'Copy the whole program', 'Copy formats the complete active source onto your clipboard without editing the document. It does not copy only the visible lines. For a language-tagged Markdown fence, use the Markdown packaging tool later in this tour.', '#copy', 'editor'),
  step('Run and debug', 'Supply input first', 'Put all stdin here before running. The program reads it and then reaches EOF; this is not an interactive terminal. PHP reads the CGI request body through php://input. SQLite has no stdin and starts with a fresh in-memory database each Run.', '#input-pane .panel-heading', 'input'),
  step('Run and debug', 'Run deliberately', 'Run, or Ctrl/Cmd + Enter, executes the active source locally through its actual provider. Initial downloads and compilation can take time. These are console programs, not browser DOM or Node.js applications; packages cannot be installed.', '#run', 'editor'),
  step('Run and debug', 'Understand the console', 'Read stdout, stderr and the final run state here. A located error highlights its source line; infrastructure errors remain in the console. Stop disposes the owned runtime. The console is shared across tabs, not a separate saved terminal for each program.', '#run-state', 'console'),
  step('Run and debug', 'Set a breakpoint', 'Place the cursor on a source line and choose this control or F9; clicking the left gutter also toggles a breakpoint. Breakpoints pause supported debug runs. Setting one does not run code, and ordinary Run does not stop at it.', '#toggle-breakpoint', 'editor'),
  step('Run and debug', 'Debug is a separate mode', 'Debug supports JS/TS, synchronous console C#, and educational C/C++. Pause, Step into and Continue reveal supported locals and parameters. Async features and full C++/STL are not qualified; other languages have no debugger. Normal Run remains separate.', '#debug', 'editor'),
  step('DSA library', 'Open the building-block shelf', 'The floating DSA library button opens a language-aware dock. Browse by need and roadmap stage. A missing native variant stays unavailable; Java templates are editor-only. The tour only opens the dock, never visits a block in your saved recents.', '#dsa', 'editor'),
  step('DSA library', 'Find the right family', 'Search by the job you need, such as counting or shortest paths. Filters narrow roadmap stage, topic and active-language readiness. Categories follow the preserved HashMap-first roadmap; reference topics are not claims of implemented helpers.', '#dsa-filters-toggle', 'library'),
  step('DSA library', 'Helper: reusable code', 'Select a block, then Helper to inspect reusable code. Insert adds the complete helper at the cursor as one Undo step, preserving selected text. You still place it in the right scope and adapt signatures/imports. The tour inserts nothing.', '#dsa-tab-helper', 'library'),
  step('DSA library', 'Example: a safe starting point', 'Example holds an editable draft. Open example creates an independent tab rather than replacing your program, and nothing runs automatically. Page controls display long code in pieces; Copy, Insert and Open use the complete source.', '#dsa-tab-example', 'library'),
  step('DSA library', 'Learn before placing a block', 'Learn explains purpose, inputs, outputs, complexity and pitfalls. Choose Language behavior for native API surprises, original examples and sources: C# HashSet.Add reports duplicates, while JS Set.add returns the Set. The pin icon keeps a favorite. Reading never runs or inserts code.', '#dsa-tab-learn', 'library'),
  practice('Practice and DSA', 'cases', 'Verify several cases', 'After the tour, open this tool and paste 1..8 JSON cases with stdin and expected strings. Verify uses a fresh actual runtime for each case. Exact stdout is the default; normalization is explicit. Failed execution never counts as a passing case.'),
  practice('Practice and DSA', 'benchmark', 'Measure real browser runs', 'Choose 1..5 measured runs and an optional excluded warmup. Benchmark uses the current source and input without editing them. Startup, active and total are observed wall time, not pure CPU time or an inferred Big-O. Failed runs produce no statistics.'),
  practice('Practice and DSA', 'differential', 'Compare two implementations', 'Paste a same-language reference and 1..4 input cases. Candidate and reference run separately through the actual provider. Only successful matching stdout agrees; two identical failures do not. Agreement is useful evidence, not proof either algorithm is correct.'),
  practice('Practice and DSA', 'generator', 'Generate repeatable input', 'Pick an array, matrix, string or graph shape and a seed. The same seed/settings reproduce the sample. Inspect the result, then explicitly apply it to stdin if wanted; adapt size headers to your program. Generated graphs may be disconnected.'),
  practice('Practice and DSA', 'literals', 'Turn JSON into native literals', 'Paste a small validated JSON value and convert it for the active language. Copy the full expression into your code. Supported shapes differ by language; this is not a translator for arbitrary programs or an automatic editor replacement.'),
  practice('Practice and DSA', 'trace', 'Watch an algorithm in small steps', 'Choose binary search, prefix sums or BFS and provide the expected input shape. Build a trace, then step through its explanation. This illustrates a shipped algorithm; it does not execute or debug your own source. Binary search needs sorted input.'),
  practice('Practice and DSA', 'guide', 'Choose a pattern by its contract', 'Choose a goal and the assumption your problem really satisfies. The guide recommends an available building block and explains why. Check those assumptions yourself: a recommendation is not a promise that every similar-looking problem has the same solution.'),
  practice('Practice and DSA', 'compare', 'Compare two building blocks', 'Select two DSA blocks and a dimension: inputs/outputs, complexity, pitfalls, usage cues or language availability. Read one compact comparison at a time. Complexity comes from documented contracts, not benchmark measurements.'),
  practice('Practice and DSA', 'snippets', 'Keep a useful fragment deliberately', 'Preview the editor selection, or the whole source when nothing is selected. Save explicitly to your browser-local shelf, then insert deliberately later. Fragments are not encrypted or cloud-backed; the tour never saves your code.'),
  practice('Practice and DSA', 'quick-access', 'Return to favorite blocks', 'Pin a block from its DSA header, then use Favorites here. Recents lists recently opened blocks separately. Both remember stable block IDs rather than your program text; unavailable active-language variants remain unavailable.'),
  practice('Inspect and transform', 'regex', 'Try a bounded regular expression', 'Enter a JavaScript-flavor expression, flags and sample text. Test shows matches, groups and UTF-16 offsets; g finds all matches. A disposable worker limits runaway expressions. This is JavaScript regex even when your editor uses another language.'),
  practice('Inspect and transform', 'output-diff', 'Find an exact output mismatch', 'Paste expected and actual output, switching input side as needed. Compare shows aligned lines and the first differing code unit. Textareas normalize newlines; choose JSON-string inputs for exact escaped CR/LF distinctions. Nothing executes or edits the program.'),
  practice('Inspect and transform', 'bits', 'Inspect fixed-width integers', 'Enter A and B in decimal, hex or binary; choose 8/16/32/64 bits and a shift. Inspect wraps results to that width using exact BigInt arithmetic. Signed values use two\'s complement; logical and arithmetic right shifts differ.'),
  practice('Inspect and transform', 'unicode', 'See what a string contains', 'Paste text to inspect graphemes, Unicode code points, UTF-16 positions and UTF-8 bytes. Choose a normalization only when you want to copy that changed representation. It never silently normalizes the source editor.'),
  practice('Inspect and transform', 'counting', 'Calculate exact combinations', 'Select combinations, permutations, factorials or Catalan numbers. Supply bounded n/k and an optional positive modulus. Results use exact integers, including composite moduli; this is a calculator, not a guess about which counting model fits your problem.'),
  practice('Inspect and transform', 'graph-data', 'Inspect a supplied graph', 'Paste a zero-based JSON edge list and vertex count; choose directed or undirected. Convert adjacency/edge-list data or inspect degrees, components and valid topological orderings. Loops and parallel edges are retained. No shortest-path calculation is claimed.'),
  practice('Inspect and transform', 'json-pointer', 'Select a JSON value precisely', 'Paste JSON and an RFC 6901 pointer. Empty selects the root; / selects an empty key; ~1 escapes slash and ~0 escapes tilde. Query and child discovery do not evaluate JavaScript, and this is not JSONPath.'),
  practice('Inspect and transform', 'digest', 'Verify a text digest', 'Choose SHA-256, SHA-384 or SHA-512, paste text and optionally an expected hex digest. Compute compares locally through WebCrypto. Whitespace matters, but textarea CRLF becomes LF. This is a text checksum, not file-byte hashing, encryption or password protection.'),
  practice('Inspect and transform', 'table', 'Convert pasted tables', 'Choose CSV or TSV and JSON rows or objects. Quoting handles delimiters, doubled quotes and embedded newlines; cells stay strings. Object headers must be unique. Spreadsheet formulas are preserved, not made safe for later spreadsheet execution.'),
  practice('Inspect and transform', 'budget', 'Check an operation budget', 'Enter n, an operation budget and element size. Compare explicit coefficient-one growth models and bounded memory payloads. This does not inspect your source, infer its complexity or predict real CPU speed; use measured benchmarks separately.'),
  practice('Everyday developer tools', 'markdown', 'Copy code with a safe Markdown fence', 'Package the active selection, or the complete program if no selection exists. Choose backticks or tildes; the fence grows past any contained run. Copy the result into documentation or chat. Source stays unchanged and nothing is saved.'),
  practice('Everyday developer tools', 'http', 'Build a request without sending it', 'Paste JSON url/method/headers/body and choose fetch, cURL or PowerShell. Build copies a quoted recipe for another environment. No network request is sent. URL credentials and unsupported inputs are rejected; target API, CORS and header rules still apply.'),
  practice('Everyday developer tools', 'codecs', 'Encode or decode text strictly', 'Choose Base64, Base64url or a URL component, then encode/decode UTF-8 text. Malformed bytes and noncanonical padding fail rather than becoming replacement characters. Literal + stays plus in URL-component decoding; this is not binary/file conversion.'),
  practice('Everyday developer tools', 'time', 'Convert one unambiguous instant', 'Choose explicit-offset ISO, epoch seconds or milliseconds, then an IANA timezone. Convert shows the same instant in UTC and local time, including daylight-saving rules. Impossible dates and timezone-free wall times are rejected. No system clock is changed.'),
  practice('Everyday developer tools', 'cron', 'Preview a UTC schedule', 'Enter a supported numeric five-field cron expression and explicit reference instant. Preview finds at most five future times within 366 days. It never schedules a job. Unsupported syntax or an exhausted horizon is reported; Cancel stops the owned worker.'),
  practice('Everyday developer tools', 'jwt', 'Decode claims without trusting them', 'Use a synthetic development token, never production credentials. Inspect shows header, payload and claim times against your explicit reference. SIGNATURE UNVERIFIED always means no authentication, issuer validation or permission check. Nothing is uploaded or saved.'),
  practice('Everyday developer tools', 'colors', 'Compare two colors', 'Enter supported hex, rgb(a) or hsl(a) colors with an opaque background. Convert/check shows composited foreground contrast and AA/AAA thresholds. It does not change the IDE theme or guarantee readability over arbitrary wallpaper.'),
  practice('Everyday developer tools', 'jsonl', 'Explore pasted JSON records', 'Paste synthetic JSON-object records, one per line. Filter by literal text/exact level or sort valid explicit-offset timestamps. Malformed lines fail with their original line number. No log collection, file access, query execution or upload occurs.'),
  practice('Everyday developer tools', 'semver', 'Check version precedence and ranges', 'Enter complete SemVer versions and a supported range. Compare/check uses exact numeric precedence and explicit prerelease rules. Caret, tilde, comparisons, AND and OR are supported; npm dependency resolution, partial versions and wildcards are not.'),
  practice('Everyday developer tools', 'cidr', 'Inspect an IP network exactly', 'Enter strict IPv4 or IPv6 CIDR and an optional same-family address. Calculate shows exact bounds/count and membership, not reachability. IPv4 /31 and /32 have special host rules; IPv6 has no broadcast. No packets or DNS requests are sent.'),
  step('Make it yours', 'Keep the look you like', 'Choose an existing whole-site theme here; the sun/moon control selects its paired mode. Wallpaper settings separately adjust image brightness, glass and text gain. Saved customizations survive ordinary reloads. Changing a theme deliberately restores its matching background.', '#editor-theme', 'editor'),
  step('Make it yours', 'Find any tool quickly', 'After closing the tour, press Ctrl/Cmd + Shift + P and search a command or exact tool name. Arrow keys select; Enter opens it. Search Guided tutorial to replay. Monaco F1 remains a separate editor menu.', '#workbench', 'editor'),
  step('Make it yours', 'Ready to try it yourself', 'Finish returns your previous layout. Your program, input, breakpoints, theme and saved fragments are untouched. Start with one tool and a small synthetic example; run or insert only when you choose. Help keeps the full reference and this replayable tutorial.', '#copy', 'editor'),
];

interface TutorialHost {
  locked: () => boolean;
  capture: () => () => void;
  prepare: (step: TutorialStep) => void;
  warn: (message: string) => void;
}
export function createTutorial(host: TutorialHost) {
  document.getElementById('app')!.insertAdjacentHTML('beforeend', `
    <dialog id="tutorial-dialog" aria-labelledby="tutorial-title" aria-describedby="tutorial-text">
      <div id="tutorial-spotlight" aria-hidden="true"></div>
      <section id="tutorial-card">
        <div class="dialog-heading"><small id="tutorial-progress" role="status"></small>${action('tutorial-close', 'Close guided tutorial', 'close')}</div>
        <label class="sr-only" for="tutorial-chapter">Tutorial chapter</label><select id="tutorial-chapter"></select>
        <h2 id="tutorial-title" tabindex="-1"></h2>
        <p id="tutorial-text" aria-live="polite"></p>
        <nav class="tutorial-controls" aria-label="Tutorial steps"><button id="tutorial-back">Back</button><button id="tutorial-next">Next</button></nav>
      </section>
    </dialog>`);
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const dialog = element<HTMLDialogElement>('tutorial-dialog');
  const card = element('tutorial-card'), spotlight = element('tutorial-spotlight');
  const chapter = element<HTMLSelectElement>('tutorial-chapter');
  const chapters = [...new Set(tutorialSteps.map(item => item.chapter))];
  for (const name of chapters) chapter.add(new Option(name, name));
  let index = 0, active = false, frame = 0;
  let details: string[] = [], detail = 0;
  let restore: (() => void) | undefined;
  let target: HTMLElement | null = null;
  function close() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame); observer.disconnect();
    dialog.close();
    document.body.removeAttribute('data-touring');
    restore?.(); restore = undefined; target = null;
    element('help').focus({ preventScroll: true });
  }
  function fail(error: unknown) {
    close();
    host.warn(`Guided tutorial stopped: ${errorText(error)} Your program was not changed.`);
  }
  function position() {
    if (!active || !target) return;
    const bounds = target.getBoundingClientRect();
    const left = Math.max(6, bounds.left - 4), top = Math.max(6, bounds.top - 4);
    const right = Math.min(innerWidth - 6, bounds.left + Math.min(bounds.width, 240) + 4);
    const bottom = Math.min(innerHeight - 6, bounds.top + Math.min(bounds.height, 72) + 4);
    if (right <= left || bottom <= top) { fail(new Error('The highlighted control is outside the visible workspace.')); return; }
    Object.assign(spotlight.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    const width = card.offsetWidth, height = card.offsetHeight, gap = 12;
    const candidates = [
      { x: left, y: bottom + gap }, { x: left, y: top - height - gap },
      { x: right + gap, y: top }, { x: left - width - gap, y: top },
    ].map(point => ({
      x: Math.max(gap, Math.min(innerWidth - width - gap, point.x)),
      y: Math.max(gap, Math.min(innerHeight - height - gap, point.y)),
    }));
    const overlap = (point: { x: number; y: number }) =>
      Math.max(0, Math.min(point.x + width, right) - Math.max(point.x, left)) *
      Math.max(0, Math.min(point.y + height, bottom) - Math.max(point.y, top));
    candidates.sort((a, b) => overlap(a) - overlap(b));
    if (overlap(candidates[0]) > 0) {
      const text = details[detail], split = text.lastIndexOf(' ', Math.ceil(text.length / 2));
      if (split > 0) {
        details.splice(detail, 1, text.slice(0, split), text.slice(split + 1));
        renderDetail(); position(); return;
      }
      fail(new Error('There is not enough visible space for this tutorial step.'));
      return;
    }
    card.style.left = `${candidates[0].x}px`; card.style.top = `${candidates[0].y}px`;
  }
  function renderDetail() {
    element('tutorial-text').textContent = details[detail];
    element('tutorial-progress').textContent = `Step ${index + 1} / ${tutorialSteps.length}${details.length > 1 ? ` · Detail ${detail + 1} / ${details.length}` : ''}`;
    element<HTMLButtonElement>('tutorial-back').disabled = index === 0 && detail === 0;
    element('tutorial-next').textContent = detail + 1 < details.length ? 'More' : index === tutorialSteps.length - 1 ? 'Finish' : 'Next';
  }
  function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(position); }
  const observer = new ResizeObserver(schedule);
  function show(next: number) {
    if (!active) return;
    try {
      if (dialog.open) dialog.close();
      index = next;
      const current = tutorialSteps[index];
      host.prepare(current);
      target = document.querySelector<HTMLElement>(current.target);
      if (!target || !target.getClientRects().length) throw new Error('The highlighted control is not available.');
      chapter.value = current.chapter;
      element('tutorial-title').textContent = current.title;
      details = [current.text]; detail = 0; renderDetail();
      dialog.dataset.step = String(index);
      dialog.showModal();
      observer.disconnect(); observer.observe(card); observer.observe(target);
      position(); schedule();
      element('tutorial-title').focus({ preventScroll: true });
    } catch (error) { fail(error); }
  }
  element('tutorial-close').onclick = close;
  element('tutorial-back').onclick = () => {
    if (detail > 0) { detail--; renderDetail(); position(); }
    else show(Math.max(0, index - 1));
  };
  element('tutorial-next').onclick = () => {
    if (detail + 1 < details.length) { detail++; renderDetail(); position(); }
    else if (index === tutorialSteps.length - 1) close();
    else show(index + 1);
  };
  chapter.onchange = () => show(tutorialSteps.findIndex(item => item.chapter === chapter.value));
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  document.addEventListener('keydown', event => {
    if (!active) return;
    if (event.key === 'Tab') {
      event.preventDefault(); event.stopImmediatePropagation();
      const controls = [...card.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('button:not(:disabled), select')];
      const current = controls.findIndex(control => control === document.activeElement);
      const next = current < 0 ? event.shiftKey ? controls.length - 1 : 0 : (current + (event.shiftKey ? controls.length - 1 : 1)) % controls.length;
      controls[next].focus({ preventScroll: true });
      return;
    }
    if ((event.ctrlKey || event.metaKey) && (event.key === 'Enter' || event.key.toLowerCase() === 'p')) {
      event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    if (event.target instanceof HTMLSelectElement) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault(); event.stopImmediatePropagation();
      if (event.key === 'ArrowRight') element('tutorial-next').click();
      else element('tutorial-back').click();
    }
  }, true);
  window.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  return {
    start() {
      if (active) return;
      if (host.locked()) { host.warn('Finish execution/debugging/formatting and exit fullscreen before starting the guided tutorial.'); return; }
      try {
        restore = host.capture();
        active = true;
        document.body.dataset.touring = 'true';
        show(0);
      } catch (error) { fail(error); }
    },
  };
}

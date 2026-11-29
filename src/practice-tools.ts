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
import { comparePracticeOutput, executePractice, parsePracticeCases, parsePracticeInputs, summarizePracticeSamples, type PracticeInput, type PracticeSample } from './practice-execution.ts';
import { combinatorics, complexityBudget, integerBits } from './math-tools.ts';
import { inspectUnicode, outputDifference, queryJson, textDigest } from './text-tools.ts';
import { convertTable, graphWorkbench } from './data-tools.ts';
import { MAX_SOURCE } from './workspace.ts';
import { markdownCode, httpRecipe, textCodec, inspectJwt, colorContrast } from './web-tools.ts';
import { timestampView } from './time-tools.ts';
import { exploreJsonl, semverCheck, cidrView } from './developer-data.ts';
import type { CronResult } from './cron-worker.ts';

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
  ['differential', 'Differential execution runner', 'Compare the current program with a pasted same-language reference on 1..4 JSON cases containing stdin (optional name). Each candidate/reference run uses a fresh actual browser provider and exclusive execution lease. Only zero-exit matching stdout counts as agreement; stderr is retained but not compared. A provider failure stops the batch; a null reference means it was not run after candidate failure. Java stays editor-only. Programs may both be wrong; agreement is not a correctness proof. Nothing edits your source/input or saves the reference. Cancel/close/Stop destroys the owned runtime.'],
  ['generator', 'Seeded input generator', 'Repeatable arrays, matrices, lowercase strings and simple undirected graphs. Output includes size headers; adapt it to your judge. Graphs may be disconnected.'],
  ['literals', 'Native sample literals', 'Validated JSON becomes a native expression for the active language. C/C++ support integer arrays/scalars and ASCII strings; C++ arrays need <vector>. C#/Java support arrays/scalars. SQLite supports scalars. Lua cannot preserve null. Numbers use JavaScript safe-integer precision.'],
  ['trace', 'Algorithm trace explorer', 'An illustration of a shipped algorithm, not a debugger for your program. Binary search needs sorted integers; BFS takes adjacency lists and a source vertex.'],
  ['guide', 'DSA pattern decision guide', 'Choose a goal and its assumptions. Recommendations explain a shipped contract, not a proof that it solves every problem.'],
  ['compare', 'Compare DSA contracts', 'Compare two shipped building blocks, one dimension at a time. Complexity comes from their contracts, not measured speed.'],
  ['regex', 'Regex playground', 'JavaScript regular-expression flavor, regardless of editor language. Add g for all matches. Offsets count UTF-16 code units; unmatched groups show null. A disposable worker is terminated after two seconds; previews and match counts are bounded.'],
  ['snippets', 'Personal snippet shelf', 'Explicitly save the current selection, or the current source if nothing is selected. Up to 20 fragments / 160,000 characters total; 16,000 per fragment. Stored only in this browser/profile, not encrypted or cloud-backed. Insert is one Undo step and never replaces selected text.'],
  ['quick-access', 'DSA quick access', 'Pin blocks using Pin in the DSA library header. Favorites and the 12 most recently opened blocks are stored locally by stable block ID, never by your program contents. Missing language variants remain unavailable.'],
  ['output-diff', 'Output difference inspector', 'Compare outputs without running code. Each input accepts 16,000 UTF-16 units / 200 decoded lines. Browsers normalize textarea newlines: choose JSON-string input and paste quoted strings with escaped CR/LF when that distinction matters. Exact comparison preserves decoded CR, final newlines and spaces; optional normalization matches the case verifier. Line alignment uses longest common subsequences; first mismatch reports a zero-based UTF-16 offset and hexadecimal code units. Switch the input view to edit either side.'],
  ['bits', 'Exact integer and bit lab', 'BigInt arithmetic, not JavaScript 32-bit operators. A/B accept signed decimal, 0x hex or 0b binary up to 80 characters. Every displayed operation wraps modulo the selected 8/16/32/64-bit width. Signed values use two\'s complement; logical right shift fills zeros, arithmetic right shift extends the sign. Shift may equal the width.'],
  ['unicode', 'Unicode string inspector', 'Up to 2,048 UTF-16 units. Inspect graphemes, code points, UTF-16 offsets and actual UTF-8 bytes, or copy a deliberate NFC/NFD/NFKC/NFKD normalization. Grapheme rules follow this browser\'s Unicode version. Lone surrogates are identified; TextEncoder replaces them with U+FFFD. Normalization is never applied to your program.'],
  ['counting', 'Exact combinatorics calculator', 'Exact combinations nCk, permutations nPk, factorials and Catalan numbers. n is 0..2,000, or 0..1,000 for Catalan; k is 0..n. Optional positive modulus accepts the same bounded exact integer syntax as the bit lab. Remainders are taken from the exact integer, so composite moduli work without prime assumptions.'],
  ['graph-data', 'Graph data workbench', 'Analyze your supplied JSON edge list, not a random graph or a BFS trace. Use 1..100 zero-based vertices and at most 200 [from,to] or [from,to,integerWeight] edges. Preserve loops and parallel edges. Undirected loops contribute degree two. Directed components mean weak connectivity; only acyclic directed graphs have a topological ordering. No shortest-path computation is claimed. Output adjacency JSON, analysis or n/m-prefixed edge-list input.'],
  ['json-pointer', 'JSON Pointer query lab', 'RFC 6901 string pointers: empty selects root; / selects an empty key; ~1 escapes slash and ~0 escapes tilde. This is not JSONPath, a URI fragment or JavaScript evaluation. Query existing own properties and canonical array indices only. Existing sample JSON bounds apply: 16,000 characters, 2,000 values, depth 12, safe integer precision. Pointer: 1,024 characters. Child discovery: at most 200 children. JSON output is reserialized, not original formatting.'],
  ['digest', 'Text digest and verification', 'WebCrypto SHA-256/SHA-384/SHA-512 over the submitted textarea text as UTF-8, including whitespace. Browsers normalize textarea newlines to LF: this is not a raw clipboard/file-byte checksum. Up to 64,000 UTF-16 units; lone surrogates are rejected. Optional expected hex digest is compared case-insensitively. Nothing is uploaded or saved. This is not encryption or password hashing. Cancel/close discards stale results; the browser digest itself has no abort API. Requires HTTPS or localhost and WebCrypto.'],
  ['table', 'CSV and TSV converter', 'Pasted comma/tab-delimited text to JSON and back. Quoted delimiters, doubled quotes and embedded newlines work. Rows remain strings: no numeric coercion. Object mode uses unique nonempty headers and identical own keys. Up to 32,000 text characters, 200 rows including a header, 64 columns and 2,000 cells; JSON input also uses the stricter sample bounds. Export uses CRLF records. Spreadsheet formulas are preserved, not executed or neutralized; do not paste untrusted formulas into a spreadsheet.'],
  ['budget', 'Complexity budget planner', 'Compare explicit coefficient-one growth models with your operation budget (1..10^30). n is 1..1,000,000,000. Capped exact arithmetic avoids huge exponentials/factorials; over-budget values are labelled bounds. Largest fitting positive inputs are searched only up to the stated ceiling; zero means none fits. n-log uses n*max(1,ceil(log2(n))). Array payload uses your 1..1,000,000 bytes/element and excludes overhead. This never infers your program\'s Big-O, CPU speed or peak memory.'],
  ['markdown', 'Markdown code packaging', 'Package the current selection, or the whole active program, as language-tagged Markdown. A backtick/tilde fence is longer than every contained run, so code cannot close it. Original code is retained; wrapper newlines are added around it, including a final code newline if absent. Empty code is rejected; source limit 128,000 characters. Raw Copy is unchanged. Nothing is saved or inserted.'],
  ['http', 'HTTP request recipe builder', 'Generate fetch, POSIX-shell cURL or PowerShell source from explicit JSON url/method/headers/body fields. NO request is sent. HTTP(S) only, no embedded URL credentials, unique token headers with printable ASCII values, no GET/HEAD body. JSON uses existing 16,000-character/depth/value bounds. Shell bodies cannot contain NUL. Client APIs, encodings, CORS and forbidden headers depend on the target environment; browser-local QuickJS does not gain network APIs. Inputs are transient.'],
  ['codecs', 'Strict text transport codecs', 'Encode/decode UTF-8 text with padded Base64, unpadded Base64url or URL components. Input up to 64,000 UTF-16 units; output is bounded by expansion. Malformed/noncanonical Base64, unused padding bits, invalid UTF-8 and lone surrogates fail, never silently become replacement characters. URL decoding preserves literal + (not HTML form decoding). Not opaque binary/file conversion; textarea newlines follow browser normalization.'],
  ['time', 'Timestamp and timezone workbench', 'Explicit-offset ISO YYYY-MM-DDTHH:mm:ss[.SSS]Z or +/-HH:mm; epoch seconds allow three fractional digits, milliseconds are integers. Reject impossible dates, leap seconds, 24:00 and naive local times. Format one instant using this browser IANA timezone database, including DST. Epoch seconds are exact decimal text. Does not resolve ambiguous local wall times or change clocks/timezones; no timer or persistence.'],
  ['cron', 'UTC cron preview', 'Pure UTC preview, NEVER schedules a job. Numeric five-field minute/hour/DOM/month/DOW subset: lists, ascending ranges, */step or range/step. Star clauses stand alone; singleton/step, names, aliases, ?, L, W, # and seconds are unsupported. Sunday 0 or 7. If either day field is star-based both must match; otherwise DOM OR DOW. At most five strictly future minute instants within 366 days. Exhaustion is explicit. Disposable worker; cancel/close/four-second timeout terminates it.'],
  ['jwt', 'Untrusted JWT claim inspector', 'Use synthetic development tokens only; do not paste production credentials. Three compact segments, strict canonical Base64url JSON object header/payload and optional signature. exp/nbf/iat are observed against an explicit ISO reference, not the current clock. SIGNATURE ALWAYS UNVERIFIED, including alg:none: decoding never authenticates identity, issuer or permissions. 16,000-character limit and existing sample JSON bounds. No upload, persistence or token logging.'],
  ['colors', 'CSS color and contrast lab', 'Standalone analysis, not a new theme or an IDE appearance change. #RGB[A], #RRGGBB[AA], comma rgb[a] numeric channels 0..255 or hsl[a] hue/saturation/lightness; alpha 0..1. Composite foreground on an explicitly opaque background, then calculate two-color WCAG ratio and AA/AAA normal/large thresholds. No arbitrary-wallpaper, font or whole-page accessibility guarantee. Hex output rounds to byte channels.'],
  ['jsonl', 'JSON-lines log explorer', 'Paste synthetic object records: 32,000 characters / 200 lines. Nonblank lines must be valid JSON objects under existing sample bounds; malformed lines fail with their original line number. Literal case-sensitive search uses serialized JSON; level is an exact string. Stable timestamp sorting accepts explicit ISO timestamp fields; missing/invalid timestamps are reported and sort last. No regex/query execution, log collection, upload, saving or files.'],
  ['semver', 'Semantic version compatibility', 'Strict SemVer 2.0 full versions, exact BigInt numeric precedence and ASCII prerelease ordering; build metadata is ignored for precedence. Ranges: full-version comparators, whitespace AND, || OR, caret and tilde only; no partials/wildcards/npm resolution. Up to 200 characters/version, 1,000/range, eight branches/16 comparators each. Default prerelease policy needs a named prerelease with the same core tuple in that branch; explicit Include opts in more broadly.'],
  ['cidr', 'IPv4 and IPv6 CIDR workbench', 'Exact address/prefix ranges, counts and optional same-family membership, never address enumeration, DNS or network requests. Strict decimal IPv4 without leading zeros; hexadecimal IPv6 with optional ::, no embedded IPv4 or zones. IPv4 /31 point-to-point pairs and /32 host routes have no directed broadcast; IPv6 never has broadcast. Not a reachability, allocation or public-routability claim.'],
] as const;
export type PracticeTool = typeof tools[number][0];
type Tool = PracticeTool;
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
        <section id="practice-panel-differential" class="practice-panel" hidden>
          <div class="practice-grid"><label>Input view<select id="practice-differential-part"><option value="reference">Reference program</option><option value="inputs">Input cases</option></select></label><label>Stdout comparison<select id="practice-differential-comparison"><option value="exact">Exact</option><option value="final-whitespace">Normalize endings / trailing whitespace</option></select></label></div>
          <div id="practice-differential-reference-pane" class="practice-panel"><label for="practice-reference-source">Reference in the active editor language</label><textarea id="practice-reference-source" spellcheck="false" maxlength="128000" placeholder="Paste an independent same-language reference program"></textarea></div>
          <div id="practice-differential-inputs-pane" class="practice-panel" hidden><label for="practice-differential-cases">JSON cases: stdin string, optional name</label><textarea id="practice-differential-cases" spellcheck="false" maxlength="128000">[{"name":"Example","stdin":""}]</textarea></div>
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
        <section id="practice-panel-output-diff" class="practice-panel" hidden>
          <div class="practice-grid"><label>Input view<select id="practice-diff-side"><option value="left">Left output</option><option value="right">Right output</option></select></label><label>Input form<select id="practice-diff-form"><option value="text">Text</option><option value="json-string">JSON string</option></select></label><label>Comparison<select id="practice-diff-comparison"><option value="exact">Exact</option><option value="final-whitespace">Normalize endings / trailing whitespace</option></select></label></div>
          <div id="practice-diff-left-pane" class="practice-panel"><label for="practice-diff-left">Left output</label><textarea id="practice-diff-left" spellcheck="false" maxlength="16000">42</textarea></div>
          <div id="practice-diff-right-pane" class="practice-panel" hidden><label for="practice-diff-right">Right output</label><textarea id="practice-diff-right" spellcheck="false" maxlength="16000">43</textarea></div>
        </section>
        <section id="practice-panel-bits" class="practice-panel" hidden>
          <div class="practice-grid">${input('bits-a', 'A (exact integer)', '0xffffffffffffffff', 'text')}${input('bits-b', 'B (exact integer)', '1', 'text')}
          <label>Bit width<select id="practice-bits-width"><option>8</option><option>16</option><option>32</option><option selected>64</option></select></label>${input('bits-shift', 'Shift (0..width)', '1')}</div>
        </section>
        <section id="practice-panel-unicode" class="practice-panel" hidden>
          <label>Output<select id="practice-unicode-form"><option value="inspect">Character / encoding inspection</option><option>NFC</option><option>NFD</option><option>NFKC</option><option>NFKD</option></select></label>
          <label for="practice-unicode-text">Unicode text</label><textarea id="practice-unicode-text" spellcheck="false" maxlength="2048">e&#x301; &#x1f469;&#x200d;&#x1f4bb;</textarea>
        </section>
        <section id="practice-panel-counting" class="practice-panel" hidden>
          <div class="practice-grid"><label>Operation<select id="practice-counting-kind"><option value="choose">Combinations nCk</option><option value="permute">Permutations nPk</option><option value="factorial">Factorial n!</option><option value="catalan">Catalan Cn</option></select></label>
          ${input('counting-n', 'n', '100')}${input('counting-k', 'k', '50')}${input('counting-modulus', 'Modulus (optional)', '', 'text')}</div>
        </section>
        <section id="practice-panel-graph-data" class="practice-panel" hidden>
          <div class="practice-grid">${input('graph-vertices', 'Vertices', '4')}<label>Direction<select id="practice-graph-direction"><option value="undirected">Undirected</option><option value="directed">Directed</option></select></label><label>Edge shape<select id="practice-graph-weights"><option value="unweighted">[from, to]</option><option value="weighted">[from, to, weight]</option></select></label></div>
          <label>Output<select id="practice-graph-format"><option value="analysis">Topology analysis</option><option value="adjacency">Adjacency JSON</option><option value="edge-list">Size-prefixed edge list</option></select></label>
          <label for="practice-graph-edges">JSON edge list</label><textarea id="practice-graph-edges" spellcheck="false" maxlength="16000">[[0,1],[1,2]]</textarea>
        </section>
        <section id="practice-panel-json-pointer" class="practice-panel" hidden>
          <div class="practice-grid">${input('pointer', 'JSON Pointer', '/items/0/name', 'text')}<label>Output<select id="practice-pointer-output"><option value="value">Selected JSON</option><option value="children">Child pointers</option></select></label></div>
          <label for="practice-pointer-json">JSON document</label><textarea id="practice-pointer-json" spellcheck="false" maxlength="16000">{"items":[{"name":"Ada"}]}</textarea>
        </section>
        <section id="practice-panel-digest" class="practice-panel" hidden>
          <div class="practice-grid"><label>Algorithm<select id="practice-digest-algorithm"><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option></select></label>${input('digest-expected', 'Expected hex (optional)', '', 'text')}</div>
          <label for="practice-digest-text">Exact text, including whitespace</label><textarea id="practice-digest-text" spellcheck="false" maxlength="64000">abc</textarea>
        </section>
        <section id="practice-panel-table" class="practice-panel" hidden>
          <div class="practice-grid"><label>Direction<select id="practice-table-direction"><option value="to-json">Table to JSON</option><option value="from-json">JSON to table</option></select></label><label>Delimiter<select id="practice-table-delimiter"><option value=",">Comma (CSV)</option><option value="tab">Tab (TSV)</option></select></label><label>JSON shape<select id="practice-table-layout"><option value="rows">String rows</option><option value="objects">Header objects</option></select></label></div>
          <label for="practice-table-text">Pasted table / JSON</label><textarea id="practice-table-text" spellcheck="false" maxlength="32000">name,score
Ada,42</textarea>
        </section>
        <section id="practice-panel-budget" class="practice-panel" hidden>
          <div class="practice-grid">${input('budget-n', 'Input size n', '1000')}${input('budget-operations', 'Operation budget', '1000000', 'text')}${input('budget-bytes', 'Bytes / element', '8')}</div>
        </section>
        <section id="practice-panel-markdown" class="practice-panel" hidden><label>Fence marker<select id="practice-markdown-marker"><option value="\`">Backticks</option><option value="~">Tildes</option></select></label></section>
        <section id="practice-panel-http" class="practice-panel" hidden>
          <label>Client recipe<select id="practice-http-client"><option value="fetch">JavaScript fetch</option><option value="curl">cURL / POSIX shell</option><option value="powershell">PowerShell</option></select></label>
          <label for="practice-http-json">Request JSON (not sent)</label><textarea id="practice-http-json" spellcheck="false" maxlength="16000">{"url":"https://example.com/api?tag=a&amp;tag=b","method":"POST","headers":{"Content-Type":"application/json"},"body":"{\\"message\\":\\"hello\\"}"}</textarea>
        </section>
        <section id="practice-panel-codecs" class="practice-panel" hidden>
          <div class="practice-grid"><label>Codec<select id="practice-codec-kind"><option value="base64">Base64</option><option value="base64url">Base64url</option><option value="url">URL component</option></select></label><label>Direction<select id="practice-codec-direction"><option value="encode">Encode</option><option value="decode">Decode</option></select></label></div>
          <label for="practice-codec-text">Text / encoded text</label><textarea id="practice-codec-text" spellcheck="false" maxlength="64000">hello + world</textarea>
        </section>
        <section id="practice-panel-time" class="practice-panel" hidden><div class="practice-grid"><label>Input format<select id="practice-time-format"><option value="iso">Explicit-offset ISO</option><option value="seconds">Epoch seconds</option><option value="milliseconds">Epoch milliseconds</option></select></label>${input('time-zone', 'IANA timezone', 'UTC', 'text')}${input('time-text', 'Timestamp', '2024-02-29T00:00:00Z', 'text')}</div></section>
        <section id="practice-panel-cron" class="practice-panel" hidden><div class="practice-grid">${input('cron-expression', 'Five-field UTC expression', '*/15 * * * *', 'text')}${input('cron-reference', 'After explicit ISO instant', '2024-02-29T00:00:00Z', 'text')}</div></section>
        <section id="practice-panel-jwt" class="practice-panel" hidden>
          ${input('jwt-reference', 'Reference ISO instant (signature never verified)', '2024-02-29T00:00:00Z', 'text')}
          <label for="practice-jwt-token">Synthetic development token only</label><textarea id="practice-jwt-token" spellcheck="false" maxlength="16000">${textCodec('{"alg":"none"}', 'base64url', 'encode')}.${textCodec('{"sub":"synthetic","exp":0}', 'base64url', 'encode')}.</textarea>
        </section>
        <section id="practice-panel-colors" class="practice-panel" hidden><div class="practice-grid">${input('color-foreground', 'CSS foreground', '#000000', 'text')}${input('color-background', 'Opaque CSS background', '#ffffff', 'text')}</div></section>
        <section id="practice-panel-jsonl" class="practice-panel" hidden>
          <div class="practice-grid">${input('jsonl-query', 'Literal JSON text', '', 'text')}${input('jsonl-level', 'Exact level (optional)', '', 'text')}<label>Order<select id="practice-jsonl-order"><option value="input">Original lines</option><option value="oldest">Oldest timestamp</option><option value="newest">Newest timestamp</option></select></label></div>
          <label for="practice-jsonl-text">Synthetic JSON object per line</label><textarea id="practice-jsonl-text" spellcheck="false" maxlength="32000">{"timestamp":"2024-02-29T00:00:00Z","level":"info","message":"synthetic example"}</textarea>
        </section>
        <section id="practice-panel-semver" class="practice-panel" hidden><div class="practice-grid">${input('semver-candidate', 'Candidate version', '1.2.3', 'text')}${input('semver-other', 'Compare against', '1.2.0', 'text')}${input('semver-range', 'Compatibility range', '^1.2.0', 'text')}<label>Prereleases<select id="practice-semver-prerelease"><option value="explicit">Named core tuple only</option><option value="include">Include</option></select></label></div></section>
        <section id="practice-panel-cidr" class="practice-panel" hidden><div class="practice-grid">${input('cidr-network', 'Address / prefix', '192.168.1.42/24', 'text')}${input('cidr-probe', 'Membership address (optional)', '192.168.1.200', 'text')}</div></section>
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
  let digestRun: object | undefined;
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
  element('diff-side').onchange = () => {
    for (const side of ['left', 'right']) element(`diff-${side}-pane`).hidden = value('diff-side') !== side;
  };
  element('differential-part').onchange = () => {
    for (const part of ['reference', 'inputs']) element(`differential-${part}-pane`).hidden = value('differential-part') !== part;
  };
  element('counting-kind').onchange = () => {
    element<HTMLInputElement>('counting-k').disabled = !['choose', 'permute'].includes(value('counting-kind'));
  };
  function setBusy(next: boolean) {
    busy = next;
    picker.disabled = next;
    element<HTMLButtonElement>('run').disabled = next || (['cases', 'benchmark', 'differential'].includes(selected) && host.language() === 'java');
    element('cancel').hidden = !next;
  }
  function cancel() {
    const operation = activeRun;
    activeRun = undefined;
    digestRun = undefined;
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
  async function digest() {
    const operation = {};
    digestRun = operation; setBusy(true); report('Computing the submitted text with browser WebCrypto...');
    try {
      const answer = await textDigest(value('digest-text'), value('digest-algorithm'), value('digest-expected'));
      if (digestRun !== operation) return;
      result(answer.hex);
      report(`${answer.utf8Bytes} UTF-8 bytes. ${answer.matches === undefined ? 'Digest ready.' : answer.matches ? 'Expected digest matches.' : 'Expected digest does not match.'}`, answer.matches === false);
    } catch (error) {
      if (digestRun === operation) report(`Digest failed: ${errorText(error)}`, true);
    } finally {
      if (digestRun === operation) { digestRun = undefined; setBusy(false); }
    }
    }
    function cron() {
      const request = { expression: value('cron-expression'), reference: value('cron-reference') };
      if (request.expression.length > 200 || request.reference.length > 100) throw new Error('Cron expression/reference limits: 200 / 100 characters.');
      const current = new Worker(new URL('./cron-worker.ts', import.meta.url), { type: 'module' });
      worker = current; setBusy(true); report('Calculating UTC preview in an isolated worker; nothing is scheduled.');
      const stop = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; current.terminate(); worker = undefined; setBusy(false); };
      current.onmessage = (event: MessageEvent<CronResult>) => {
        if (worker !== current) return;
        stop();
        if ('error' in event.data) { report(`Cron preview failed: ${event.data.error}`, true); return; }
        result(JSON.stringify(event.data, null, 2));
        report(`${event.data.next.length} future instant(s).${event.data.exhausted ? ' Search horizon exhausted (366 days).' : ''} Preview only; nothing scheduled.`);
      };
      current.onerror = () => { if (worker !== current) return; stop(); report('Cron preview worker failed to load or execute.', true); };
      timer = setTimeout(() => { if (worker !== current) return; stop(); report('Cron preview timed out after four seconds; worker terminated.', true); }, 4000);
      current.postMessage(request);
    }
  async function runExecution(kind: 'cases' | 'benchmark' | 'differential') {
    let operation: typeof activeRun, completion = 'Practice cancelled', failed = false;
    try {
      const cases = kind === 'cases' ? parsePracticeCases(value('cases')) : [];
      const inputs = kind === 'differential' ? parsePracticeInputs(value('differential-cases')) : [];
      const referenceSource = kind === 'differential' ? value('reference-source') : '';
      if (kind === 'differential' && (!referenceSource.trim() || referenceSource.length > MAX_SOURCE)) throw new Error(`Paste a same-language reference program of 1..${MAX_SOURCE.toLocaleString('en-US')} characters.`);
      const comparison = value(kind === 'differential' ? 'differential-comparison' : 'comparison');
      if (comparison !== 'exact' && comparison !== 'final-whitespace') throw new Error('Choose a supported stdout comparison.');
      const rounds = kind === 'benchmark' ? number('rounds') : 0, warmup = kind === 'benchmark' ? number('warmup') : 0;
      if (kind === 'benchmark' && (!Number.isInteger(rounds) || rounds < 1 || rounds > 5 || ![0, 1].includes(warmup))) throw new Error('Choose 1..5 measured runs and zero or one warmup.');
      const lease = host.acquire(cancel);
      operation = { controller: new AbortController(), release: lease.release };
      activeRun = operation;
      const owned = operation;
      setBusy(true); result('');
      const execute = (stdin: string, phase: string, source = lease.request.source) => executePractice({ ...lease.request, source, stdin }, owned.controller.signal, text => {
        if (activeRun === owned) report(`${phase}: ${text}`);
      });
      if (kind === 'differential') {
        const results: (PracticeInput & { matched: boolean; candidate: PracticeSample; reference: PracticeSample | null })[] = [];
        let providerFailed = false;
        for (const [index, item] of inputs.entries()) {
          const label = `${index + 1} / ${inputs.length}: ${item.name}`;
          const candidate = await execute(item.stdin, `Candidate ${label}`);
          if (activeRun !== owned) return;
          const reference = candidate.error !== undefined ? null : await execute(item.stdin, `Reference ${label}`, referenceSource);
          if (activeRun !== owned) return;
          const matched = !candidate.error && candidate.exitCode === 0 && reference !== null && !reference.error
            && reference.exitCode === 0 && comparePracticeOutput(candidate.stdout, reference.stdout, comparison);
          results.push({ ...item, matched, candidate, reference });
          result(JSON.stringify({ comparison, referenceMeaning: 'null: reference not run after candidate provider failure. Agreement is not a proof of correctness.', cases: results }, null, 2));
          providerFailed = candidate.error !== undefined || reference?.error !== undefined;
          if (providerFailed) break;
        }
        const matched = results.filter(item => item.matched).length;
        failed = matched !== inputs.length;
        completion = `${matched} / ${inputs.length} matched${providerFailed ? '; batch stopped after runtime failure' : ''}`;
        report(completion, failed);
      } else if (kind === 'cases') {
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
      completion = kind === 'cases' ? 'Verification failed' : kind === 'benchmark' ? 'Benchmark failed' : 'Differential run failed'; failed = true;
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
      if (selected === 'cases' || selected === 'benchmark' || selected === 'differential') {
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
      } else if (selected === 'output-diff') {
        const comparison = value('diff-comparison');
        if (comparison !== 'exact' && comparison !== 'final-whitespace') throw new Error('Choose a supported comparison.');
        const difference = outputDifference(value('diff-left'), value('diff-right'), comparison, value('diff-form'));
        result(JSON.stringify(difference, null, 2)); report(difference.equal ? 'Outputs match under the selected comparison.' : 'Outputs differ. Inspect the first code-unit mismatch and aligned lines.');
      } else if (selected === 'bits') {
        result(JSON.stringify(integerBits(value('bits-a'), value('bits-b'), number('bits-width'), number('bits-shift')), null, 2));
        report('Exact fixed-width patterns; signed and unsigned views share the same bits.');
      } else if (selected === 'unicode') {
        result(inspectUnicode(value('unicode-text'), value('unicode-form'))); report('Computed locally; your original text and program are unchanged.');
      } else if (selected === 'counting') {
        result(JSON.stringify(combinatorics(value('counting-kind'), number('counting-n'), number('counting-k'), value('counting-modulus')), null, 2));
        report('Exact integer answer; any remainder uses the supplied positive modulus.');
      } else if (selected === 'graph-data') {
        result(graphWorkbench(value('graph-edges'), number('graph-vertices'), value('graph-direction'), value('graph-weights'), value('graph-format')));
        report('Zero-based vertices; loops and parallel edges preserved. Directions and weights are explicit.');
      } else if (selected === 'json-pointer') {
        result(queryJson(value('pointer-json'), value('pointer'), value('pointer-output'))); report('Selected own JSON data; no code or query expression was evaluated.');
      } else if (selected === 'digest') {
        void digest();
      } else if (selected === 'table') {
        const delimiter = value('table-delimiter');
        if (![',', 'tab'].includes(delimiter)) throw new Error('Choose comma or tab.');
        result(convertTable(value('table-text'), value('table-direction'), delimiter === 'tab' ? '\t' : ',', value('table-layout')));
        report('Cells remain strings. Complete copy includes hidden result pages.');
      } else if (selected === 'budget') {
        result(JSON.stringify(complexityBudget(number('budget-n'), value('budget-operations'), number('budget-bytes')), null, 2));
        report('Mathematical models, not inferred code complexity or runtime predictions.');
      } else if (selected === 'markdown') {
        const fragment = host.fragment();
        result(markdownCode(fragment.source, fragment.language, value('markdown-marker')));
        report('Selection / source packaged. Wrapper newlines are explicit; raw Copy and your program are unchanged.');
      } else if (selected === 'http') {
        result(httpRecipe(value('http-json'), value('http-client'))); report('Recipe generated only. No HTTP request was sent; target APIs and policies still apply.');
      } else if (selected === 'codecs') {
        result(textCodec(value('codec-text'), value('codec-kind'), value('codec-direction'))); report('Strict UTF-8 text conversion; literal plus is not a form-space.');
      } else if (selected === 'time') {
        result(JSON.stringify(timestampView(value('time-text'), value('time-format'), value('time-zone')), null, 2)); report('One explicit instant, formatted locally. System settings unchanged.');
      } else if (selected === 'cron') {
        cron();
      } else if (selected === 'jwt') {
        result(JSON.stringify(inspectJwt(value('jwt-token'), value('jwt-reference')), null, 2)); report('UNVERIFIED SIGNATURE. Decoded claims are untrusted; no authentication performed.');
      } else if (selected === 'colors') {
        result(JSON.stringify(colorContrast(value('color-foreground'), value('color-background')), null, 2)); report('Explicit two-color contrast, not an IDE theme or wallpaper assessment.');
      } else if (selected === 'jsonl') {
        result(JSON.stringify(exploreJsonl(value('jsonl-text'), value('jsonl-query'), value('jsonl-level'), value('jsonl-order')), null, 2)); report('Literal filtered records; malformed lines fail and timestamp problems remain explicit.');
      } else if (selected === 'semver') {
        result(JSON.stringify(semverCheck(value('semver-candidate'), value('semver-other'), value('semver-range'), value('semver-prerelease')), null, 2)); report('Strict SemVer and documented range subset; no packages looked up or installed.');
      } else if (selected === 'cidr') {
        result(JSON.stringify(cidrView(value('cidr-network'), value('cidr-probe')), null, 2)); report('Exact network range and membership only; no packets or DNS requests.');
      } else if (selected === 'regex') regex();
      else throw new Error('This tool is unavailable.');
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
    element('run').textContent = {
      cases: 'Verify cases', benchmark: 'Benchmark', differential: 'Compare implementations', generator: 'Generate', literals: 'Convert',
      trace: 'Build trace', guide: 'Find a pattern', compare: 'Compare', regex: 'Test regex',
      snippets: 'Preview', 'quick-access': 'Preview', 'output-diff': 'Compare outputs', bits: 'Inspect bits',
      unicode: 'Inspect / normalize', counting: 'Calculate', 'graph-data': 'Analyze / convert',
      'json-pointer': 'Query JSON', digest: 'Compute / verify digest', table: 'Convert table', budget: 'Plan budget',
      markdown: 'Package selection / source', http: 'Build recipe (do not send)', codecs: 'Encode / decode text',
      time: 'Convert instant', cron: 'Preview UTC times', jwt: 'Inspect untrusted claims',
      colors: 'Convert / check contrast', jsonl: 'Explore pasted records', semver: 'Check compatibility', cidr: 'Calculate subnet',
    }[id];
    setBusy(false);
    report(['cases', 'benchmark', 'differential'].includes(id) && host.language() === 'java' ? 'Java is editor-only; no qualified execution provider.' : ''); show('configure');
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
    button.textContent = title; button.title = help; button.dataset.practiceTool = id; button.onclick = () => open(id);
    launchers.append(button);
  }
  let toolsPage = 0;
  const launcherPageSize = () => document.body.hasAttribute('data-touring') ? 1 : innerWidth <= 560 ? 2 : innerHeight < 560 ? 4 : 6;
  function renderLaunchers() {
    const perPage = launcherPageSize();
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
    captureLauncherPage() { const previous = toolsPage; return () => { toolsPage = previous; renderLaunchers(); }; },
    revealLauncher(id: Tool) { toolsPage = Math.floor(tools.findIndex(([name]) => name === id) / launcherPageSize()); renderLaunchers(); },
    commands: (): WorkbenchCommand[] => tools.map(([id, title, help]) => ({ id: `practice-${id}`, title, detail: 'Practice tools', keywords: help, run: () => open(id) })),
  };
}

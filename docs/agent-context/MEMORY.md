# Public project memory

These are CompilerOTG-specific decisions and engineering lessons, not universal
preferences or evidence of human acceptance.

## Product and interface decisions

- Keep a static, account-free GitHub Pages IDE with browser-local execution;
  no source-upload execution server, hosted credential or secret-bearing
  recurring tracking automation is authorized.
- Preserve square rectangular Material Design surfaces, frosted glass and
  DeepSeaFoam / Harbor Daylight. DeepSeaFoam leads the README; the owner's
  named favorites are DeepSeaFoam, Plum, Sakura and Glacier.
- Keep everyday controls visibly discoverable. Independent editor, console
  and debugger word-wrap buttons addressed an explicit owner correction:
  feature counts do not substitute for visible utility. The GitHub navbar
  action uses an icon linking to this repository.
- Each theme selector owns its wallpaper/glass/text settings and default-
  following markers. Switching restores that theme's supplied/custom values.
  Default and named DeepSeaFoam remain separate settings owners even if their
  resolved palette/photo matches. Reset affects only the active profile.
- A screenshot's incidental selector does not override its explicit named
  assignment: the supplied Glacier settings belong to Glacier even though
  that screenshot displayed the DeepSeaFoam selector.

## Documentation and media

- Root README stays image-led with exactly three words per visible caption;
  descriptive image alt text remains useful. Detailed prose belongs in the
  linked [overview](../overview.md), not discarded to shorten the showcase.
- Capture actual browser pixels at device scale 2, not enlarged old images.
  Desktop captures are 2880x1800; language-reading captures are 2560x1600.
  Use lossless true-color animated WebP for normal README playback and retain
  native-resolution GIF alternatives. GIF has a 256-color-per-frame limit;
  do not promise perfect photographic colors or unlimited zoom.
- The prior media qualification compared all 135 decoded lossless animation
  frames with their original RGB captures. Encoding fidelity, hosted playback,
  application execution and aesthetic acceptance are different proof layers.
- A transient GitHub 503 during guide review was retained as a failed attempt.
  The unchanged check later passed; it did not justify a source hotfix or a
  false claim that the first preview succeeded.

## Runtime and implementation lessons

- JS/TS have Monaco semantic services. Other languages have snippets,
  document-word suggestions and syntax highlighting, not equivalent semantic
  IntelliSense. Compiler diagnostics after Run are a separate capability.
- C# debugging uses real .NET source checkpoints. C/C++ debugging is an
  educational interpreter, not full Clang binary debugging. Keep supported
  subsets and unsupported syntax explicit in [workspace guidance](../workspace.md).
- Appearance changes must not rewrite source, advance execution or discard
  paused values. Async wallpaper completion must retain current profile
  identity/map as well as the visible values.
- Actual wallpaper transmission and reading contrast need separate checks.
  CSS backdrop-filter, a pleasing photograph or supplied slider values alone
  do not certify contrast over arbitrary user images.
- Read-only tutorials can mutate recent-visit/layout state indirectly.
  Preview without recording visits, capture/restore presentation state, and
  refuse takeover of an active run rather than cancel it.
- Paginated readers must retain contiguous source/text and consume the full
  source for Copy/Insert/Open. Do not replace real behavior checks with
  metadata-size proxies or counts.
- Stop, timeout and completion destroy disposable execution state. WASI,
  workers, CSP and opaque-origin frames are defense in depth, not proof that
  hostile programs are harmless or browser memory has a hard program quota.

## Workflow and recovery

- Keep numbered eight-field TODO workstreams, stable `cotg-NN` identities,
  a navigation index and a perpetual development ledger. Synchronize reviewed
  public-safe workstreams to their original issue and Project item; preserve
  backlinks and distinguish issue state from Project status.
- Commit coherent verified outcomes with the required identity. Publish only
  within current authority. Read back the exact remote SHA and relevant run;
  a passing fixture or local build does not prove deployment.
- Root `/dist/` stays anchored: broad `dist/` exclusion would hide versioned
  nested runtime distributions. `/.agent-context/` protects the private store;
  this public edition is deliberately outside it.
- The real-Git ignore regression uses binary NUL-delimited stdin/stdout.
  Windows text-mode CRLF conversion otherwise became filename content rather
  than testing the intended paths.
- Honor scope reductions immediately. The owner canceled backup/copy creation
  and agent deletion, then selected hosted-only use. Interrupted artifacts are
  not a completed backup. Source publication does not preserve browser data,
  original captures, private session history or unreachable Git objects.
- Public continuity is now explicitly required. Keep this reviewed project-only
  edition available from a clone without exposing the private original.

## Canonical detail

Use the [documentation index](../README.md), [development guide](../development.md),
[runtime assets and licenses](../runtime-assets.md), [DSA guide](../dsa.md),
[language contracts](../dsa-language-concepts.md) and
[TODO index](../../TODO/00_INDEX.todo) instead of duplicating every implementation.

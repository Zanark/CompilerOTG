# Local cleanup and recovery

A fresh clone restores committed source, documentation, README media, theme
wallpapers, runtime binaries and license notices. Runtime acquisition scripts
are not required for an ordinary build: the retained binaries are versioned.
Follow [the development commands](development.md) to restore npm dependencies.

## Optional manual cleanup

Stop any local preview or test process that uses a directory before removing
it. Do not remove checked-in images simply because they are large: README
media lives in `docs/assets`, and the application needs `public`.

| Local directory | What removal means |
|---|---|
| `node_modules` | Reinstall with `npm ci --ignore-scripts`. |
| `dist` | Recreate with `npm run build` after dependency restore. |
| `test-results`, `playwright-report`, Python `__pycache__` directories | Generated test/cache output; retain any failure evidence you still need. |
| `.local/review-test` | Historical isolated build copies; not needed by the published site. |
| `.local/previews` | Historical local review builds; removing them breaks any local preview still using them. |
| `.local/published-*` | Local copies of previously published artifacts, not the GitHub Pages deployment itself. |

These are optional space-saving candidates, not an instruction to recursively
delete every ignored directory. `.local` also holds original captures,
provenance and historical receipts that a clone does not restore.

## Before deleting the whole checkout

The owner-requested [public redacted agent context](agent-context/README.md)
preserves reviewed project state, decisions, lessons and resume instructions
in Git. A new clone can use that four-file edition without the original
machine. It is not an exact backup of private session history; the original
`.agent-context` stays ignored and is not published.

Verify that the intended commits reached the remote. A clone does **not**
restore uncommitted edits, unreachable Git objects, private `.agent-context`
continuity, ignored raw captures or local-only verification receipts. Keep
anything from those categories that still matters; do not upload them blindly
to this public repository.

The IDE's browser-local projects, snippets, checkpoints, appearance and custom
wallpapers belong to their browser profile and origin, not this folder or Git.
Use the IDE's project/source export controls for code you need to keep.
Deleting the checkout does not itself clear that browser storage, but clearing
the profile, changing origin or later storage eviction can lose it. A new clone
does not constitute a backup of browser data.

The December 8 audit found the existing application history already on remote
`main`. The owner then limited the task to public-safe publication and manual
cleanup advice: no agent deletion or completed private backup is claimed.

# GitHub tracking adoption

## Adopted contract

The owner authorized public-safe setup issues and a dedicated private Project
on 2026-11-28. The repository is public; private Project visibility does **not**
make its repository issues private.

- Repository: `Zanark/CompilerOnTheGo`, node `R_kgDOV-dgaA`.
- Project: https://github.com/users/Zanark/projects/16 (private, linked only to this repository).
- Canonical descriptions and completion: reviewed local numbered workstreams.
- Stable identity: repository node ID plus `cotg-NN`, never title or issue number.
- Included: `cotg-01` foundation, `cotg-02` tracking adoption, `cotg-04` IDE,
  `cotg-05` runtimes, `cotg-06` delivery and deferred `cotg-07` Java.
- Excluded: index 00, perpetual ledger 03, private continuity and unreviewed files.
- Config: [scripts/todo-sync.json](../scripts/todo-sync.json).
- Durable mappings/baselines: [TODO/github-sync-state.json](../TODO/github-sync-state.json).
- Runtime: [scripts/todo_sync.py](../scripts/todo_sync.py).

All eight fields are projected into a bounded managed issue section. Tracking
metadata is omitted to avoid backlink-driven update loops. Human text outside
the markers and issue comments remain untouched. Local source paths in issues
are explicitly identified as unpublished until an authorized commit/push;
creating an issue does not publish this checkout.

The Project's actual Status option IDs are in config. This setup verifies
Project membership/status, not a Kanban view or visually reviewed board columns.

| Local status | Issue | Project Status |
|---|---|---|
| NOT_STARTED / DEFERRED | Open | Backlog |
| READY | Open | Ready |
| IN_PROGRESS | Open | In progress |
| IN_REVIEW | Open | In review |
| DONE | Closed / completed | Done |
| CANCELLED / SUPERSEDED | Closed / not planned | Backlog |
| BLOCKED | Open | Explicit retained stage |

For BLOCKED, add `Blocked-stage: <stage>` and `Blocker: <reason>` before
Status. Unknown/composite statuses block instead of being guessed. A board
move or manual issue lifecycle change is a conflict, not a reverse edit to
local files. Reopening locally updates the original issue/item.

## Explicit operations

Run from the repository root in PowerShell. Use Python 3.11+, Git and `gh`.
The shared manual checkout is an external credential-runner prerequisite;
this repository does not contain its credential or copy its local config.

```powershell
# Verify the required account; it must be Zanark.
python "C:\devdesk\homedesk\skill-library\skills\development-documentation-manual\scripts\with_github_token.py" -- gh api user --jq .login

# Read-only remote preview; optional local receipt only.
python "C:\devdesk\homedesk\skill-library\skills\development-documentation-manual\scripts\with_github_token.py" -- python scripts\todo_sync.py --report .todo-sync\preview.json

# Explicit authorized writes, after reviewing the preview.
python "C:\devdesk\homedesk\skill-library\skills\development-documentation-manual\scripts\with_github_token.py" -- python scripts\todo_sync.py --apply --report .todo-sync\apply.json

# Repeat to establish convergence, not just absence of new issues.
python "C:\devdesk\homedesk\skill-library\skills\development-documentation-manual\scripts\with_github_token.py" -- python scripts\todo_sync.py --apply --report .todo-sync\noop.json
```

Use `--only cotg-01` to select one bounded workstream; repeat `--only` for
multiple selections. `--help` requires no credential. Receipts are restricted
to JSON inside ignored `.todo-sync`; they cannot overwrite tracking sources.
No-op apply still performs readback but must not mutate remote objects or
rewrite identical local files.

Invoke after substantive TODO creation/update, completion, reopening or
cancellation. New workstreams require public-content review and explicit config
adoption. This is manually invoked tooling, not a scheduler, hosted workflow or
unattended/two-way service. No backlink commit or push is automatic.

## Failure and recovery

Keep one writer. The local PID lock coordinates this checkout only, not other
clones or remote edits. Never delete an existing lock without inspecting its
actual owner and unfinished operation.

Creating an issue, adding membership, setting lifecycle/status and writing a
backlink are separate operations. Atomic local state preserves creating,
adding_item and pending intent; read back the original identity after an
uncertain request. Invisible pending creation blocks rather than creating a
replacement. Failed reads are not empty inventories.

Managed title/body, lifecycle/reason and Project Status are compared to a
verified baseline. Unexpected human changes, duplicate/missing/archived mapped
items, conflicting backlinks or a repository rename/visibility change require
explicit reconciliation. Retain the old baseline, original IDs and receipts;
do not reset state merely to force a green result. Deleting a local workstream
never authorizes remote deletion. Pagination is supported for issues/items;
metadata beyond 100 fields/repository links blocks instead of truncating silently.

Source fingerprints catch observed local edits during a run. Preflight/readback
are not distributed compare-and-swap protection against every concurrent edit.
Token/path guards supplement, not replace, semantic review. Never view or print
credentials, inspect environment dumps or give the runner unreviewed child code.
No secrets, permission changes, workflow activation or deployment are part of
this adoption.

## Implementation provenance and checks

Adapted the reviewed local SpriteCanvas tracking implementation and its fixture
suite, changing only the project-specific stable-ID prefix and private workspace
name. It is self-contained here; runtime use does not import that sibling checkout.
The source was reviewed locally, not represented as a published upstream release.

Source SHA-256 receipts before adaptation:

- `scripts/todo_sync.py`: `d3bf60e6f08acc54b3445bd534ddc6152f37c13554601b90455db5e98a8783e6`.
- `tests/test_todo_sync.py`: `99e8036fbd3ace1ec0358aa4fbb7d5a80eb332559fbae4afe0f0c10d23166a85`.

Run `python -m unittest discover -s tests -p "test_*.py"`. Fixtures exercise
no-write preview, no-op persistence, conflicts, lifecycle/reopening, partial
operations/delayed visibility, source changes, identity preservation, public
payload guards, pagination, timeout handling, redaction and writer exclusion.
They do not establish that every simulated failure occurred live.

## Adoption evidence

Initial complete discovery authenticated Zanark/ADMIN, found zero repository
issues and no dedicated Project among all 14 owner Projects. Created private
Project 16, verified its sole repository link, edit access and all five actual
Status options. Initial preview selected exactly two workstreams with zero
blockers and no remote mutations.

The pilot created issue 1 and one issue-containing Project item; its immediate
explicit rerun was a no-op. Full adoption then created only issue 2 and its item.
Final independent reconciliation verified both exact managed bodies, issue/item
identities, closed/COMPLETED lifecycle, Done options, persistent backlinks,
baselines and zero pending operations.

The final explicit rerun reported two reused mappings, two no-ops, zero creates
and zero blockers. Independent before/after comparison also preserved actual
issue updatedAt values and local workstream/mapping bytes and modification times.
Final receipts are retained locally under ignored `.todo-sync`, including
`final-noop.json` and `final-independent.json`.

All 24 standard-library checks passed during adoption. These are foundation/
tracking checks, not compiler, website, browser, deployment or human acceptance.
That adoption gate predates application publication. Current hosting evidence
is in [deployment and verification](deployment.md); tracking itself remains
manually invoked, not scheduled.

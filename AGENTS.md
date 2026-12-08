# Contributor contract

## Scope and evidence

Read README.md, docs/README.md and TODO/00_INDEX.todo before changes. The
repository also retains reviewed public continuity in docs/agent-context:
read its STATE.md, MEMORY.md and JOURNAL.md when resuming from a clone without
the private store. This is a redacted project edition, not private transcripts
or permission to recreate an old session identity.
This repository contains a development foundation and a browser IDE implementation.
Do not infer runtime qualification from implementation alone. The owner selected
a static GitHub Pages IDE with browser-local
JavaScript, TypeScript, Python, C#, C, C++ and Java execution, and authorized
verified commits, push and Pages deployment. Future Scratch-like editing is
deferred. CheerpJ Community with attribution is approved for this project's
personal/educational use, but its integration failed isolation qualification.
The owner approved a six-executable-language release with Java editor-only;
do not enable an unverified Java provider. See docs/product.md for boundaries.
The owner's later language expansion adds PHP 8.2 CGI, Lua 5.4 and SQLite;
all nine executable options must retain real end-to-end browser coverage.

Keep implemented behavior, proposals, technical verification, human acceptance
and publication separate. Never claim a build, runtime, browser review or
deployment based on documentation or fixture tests.

## Development loop

1. Inspect the worktree and affected contracts; preserve unrelated changes.
2. Select or add one bounded numbered TODO workstream with observable criteria.
3. Implement the smallest complete change and focused regression checks.
4. Update affected guides, workstream evidence, index and development ledger.
5. Explicitly synchronize reviewed public-safe TODOs using the tracking guide;
   verify issue state, Project status and persistent local backlinks.
6. Hand off the actual result and limitations. Commit/push only when authorized.

Use TODO/00_INDEX.todo, stable numbered .todo files and a perpetual development
ledger. Every actual workstream retains Status, Milestone, Dependencies,
Purpose, Tasks, Acceptance criteria, Completion evidence and Completion log.
Do not substitute a flat TODO.md. Stable Workstream-ID values survive renames.
The index and perpetual ledger are excluded from issue creation.

When commits are authorized, checkpoint substantial verified outcomes, not
individual files or timers. Verify Zanark author and committer identity; do
not modify global Git identity. GitHub operations use the existing manual
credential runner and must authenticate as Zanark. Never inspect credentials.

## Documentation and ownership

Keep navigation current and source explanations beside the relevant behavior.
Use top-to-bottom box-and-arrow diagrams. Add algorithm or design-principle
chapters only when real implementation warrants them. Preserve historical
failures and superseded decisions; do not manufacture a book or source atlas.

Never publish private context, credentials, real user programs or raw logs.
Ignored files are not encrypted. No secret-bearing automation is authorized. The current delivery request
authorizes a minimal-permission Pages deployment workflow, not scheduled
tracking or hosted PAT provisioning.

This repository is an owner-designated context base. Hydrate only its ignored
.agent-context store using context-offload/context-mesh; siblings are read-only.
Never copy private continuity into public issues or documentation.

Before future runtime changes, establish separate stable-use and development
lanes including files, browser/profile storage, backends and exclusive resources.
Separate ports alone do not prove isolation. Do not restart, reload or automate
the user's active instance without explicit coordination.

## Checks

Run `python -m unittest discover -s tests -p "test_*.py"` for the foundation
and tracking tools. Use `npm run build`, `npm run test:unit` and `npm test`
for the application; see docs/development.md for the isolated browser lane.

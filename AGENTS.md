# Solagree Website Agent Standards

These standards apply to coding agents working in this repository.

## Workspace Guard

- This project belongs to Hirebrains/Solagree only.
- Use the native Linear connection in the current client (Codex Linear app or claude.ai Linear). For HireBrains, require `linear.app/hirebrains-io`. Before updating an issue, resolve its full URL, verify the workspace, identifier and UUID, and write only by the returned UUID. Before creating an issue, verify the workspace and team. If access or identity is uncertain, stop and report it. Never fall back to another server, API or identity.
- Linear team: `Hirebrains` (`HIR`); implementation issue keys begin with `HIR-`.
- Authoritative Linear project for all new and active Solagree website and portal tasks: [`SOL — Solagree`](https://linear.app/hirebrains-io/project/sol-solagree-a4e74b5a28ac/overview).
- The legacy Linear projects `Solagree` and `Solagree Portal` are historical only. Do not create or move new work there unless the user explicitly requests it.
- If a connector search returns mixed workspaces or projects, stop and narrow it to the Hirebrains workspace, `HIR` team, and `SOL — Solagree` project before reading or mutating data.

## Git And Linear

- Start task work from `develop` and use a task branch with the bare lowercase Linear issue id when available, for example `hir-242`.
- Reference the Linear issue in handoff comments and leave the issue in the correct workflow state.
- Do not merge, close, or mark Linear issues Done until implementation checks have passed and the user has asked for that action.

### Merge through a PR

`develop` takes code only through a merged GitHub pull request, never a direct push or fast-forward, small fixes too. Push the issue branch, open a ready (not Draft) PR against `develop`, and merge it with the shared script:

```sh
python3 -I -B ~/.claude/skills/plan/scripts/land_pr.py merge --repo dmitryhb/solagree-website --pr N --base develop \
  --base-sha BASE_SHA --head HEAD_SHA --method squash --subject SUBJECT --body-file FILE --no-ci
```

The PR body has the lines `Checked head:`, `Checked base:` and `Independent reviewer:`; the commit message has a `Refs` line with the issue key. No other way to merge, no `--admin`, no auto-merge. An explicit instruction from the owner wins. A merge is not permission to deploy.

## Shared Contracts

- Edit `shared/contracts/` in Portal and run `node scripts/contracts.mjs sync` there to update the manifest and copy the contracts to the Website checkout.
- Open a PR in each repository and link the two PRs to each other. Deploy Portal before Website.

## Engineering guidance

Read the [advisory rules](.standard/advisory.md) and [module map](docs/MODULE_MAP.md) before making changes, with existing project rules taking precedence.

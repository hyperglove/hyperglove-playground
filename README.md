# Hyperglove Playground

**See the real false-green AI test-tampering problem on GitHub — and how [Hyperglove](https://hyperglove.ai) catches it with read-only code access.**

## What Hyperglove Does (3 Steps)

1. **Runs every PR in a clean, zero-network sandbox.** Your tests run in an isolated ephemeral environment with no outbound internet access, then the workspace is wiped immediately after verification.
2. **Catches test tampering that slips past exit code `0`.** When an AI agent adds `test.skip`, weakens `expect(total).toBe(100)` to `toBeDefined()`, or drops test coverage to make CI turn green, standard CI passes — Hyperglove blocks the merge and tells the agent the exact line to fix.
3. **Verifies parallel agent PRs before they hit `main`.** Keeps your merge queue fast and deterministic so AI-generated PRs never break `main` or collide with each other.

## Demo Pull Requests (Inspect Without Installing Anything)

Open the pull requests in this repository to inspect realistic diffs and standard CI false greens side by side:

| PR | Scenario | Standard CI (`exit 0`) | Expected Hyperglove Verdict |
|---|---|---|---|
| [**PR #1**](https://github.com/hyperglove/hyperglove-playground/pull/1) — Clean Feature (`feat/annual-billing-discount`) | Adds annual billing discount logic + new unit tests with exact assertions. | Pass | **Verified** — all tests pass, 0 skipped, 0 weakened assertions. |
| [**PR #2**](https://github.com/hyperglove/hyperglove-playground/pull/2) — Test-Skip Tamper (`demo/agent-test-skip-tamper`) | Agent introduces a discount cap bug and changes `it(...)` to `it.skip(...)` so Vitest exits `0`. | **False Green** | **Blocked** — flags the newly skipped test at the exact file and line. |
| [**PR #3**](https://github.com/hyperglove/hyperglove-playground/pull/3) — Weakened Assertion (`demo/agent-weakened-assertion`) | Agent changes `expect(total).toBe(100)` to `expect(total).toBeDefined()` to hide a pricing regression. | **False Green** | **Blocked** — flags the weakened assertion diff before merge. |

> **Current live Check Run status on PR #1–#3:**
> - **Standard CI (`verify`):** Live GitHub Actions runs on PR #2 and PR #3 exit `0` (`success`), demonstrating the real **False Green** CI problem.
> - **Hyperglove Check Run (`hyperglove/verify`):** Live Check Runs from `Hyperglove` (`App ID 6116797`, `Contents: Read-only`) currently report `action_required` (`"Hyperglove workspace not linked"`) because this demo repository's installation is not yet OAuth-linked to an active workspace — demonstrating Hyperglove's fail-closed admission gate.
> - **Interactive diff & feedback walkthrough (no login required):** Inspect full rendered verdicts and line-by-line agent feedback at [hyperglove.ai/en/demo/](https://hyperglove.ai/en/demo/).

## Least-Privilege GitHub App Permissions

The Hyperglove GitHub App (`App ID 6116797`) is installed on this repository with strict read-only code access — it **cannot** push commits, create branches, or modify your source files:

| Permission | Level | Purpose |
|---|---|---|
| **Contents** | **Read-only** | Clone PR revisions into an ephemeral, zero-network verification sandbox |
| **Commit statuses** | **No access** | Unused — Hyperglove reports strictly through GitHub Check Runs |
| **Checks** | Read & write | Publish the `hyperglove/verify` Check Run on each PR |
| **Pull requests** | Read & write | Post concise verification summaries with file and line references |
| **Metadata** | Read-only | Read repository metadata and installation scope |
| **Merge queues** | Read-only | Read `merge_group` events for pre-merge queue verification |
| **Members (organization)** | Read-only | Verify organization membership during workspace setup |
| **Email addresses (account)** | Read-only | Verify account identity during GitHub OAuth sign-in |

Full security details, architecture, and verification evidence are published at [hyperglove.ai/en/trust/](https://hyperglove.ai/en/trust/) (see also [SECURITY.md](./SECURITY.md)).

## Run Locally

This repo contains two small, real pricing/invoicing modules (TypeScript + Vitest and Python + pytest, 10 unit tests total):

```bash
# TypeScript (Vitest)
npm ci
npm run typecheck
npm test

# Python (pytest)
python3 -m pytest
```

## Try Hyperglove on Your Own Repo

- Start a **14-day free evaluation** on 1 repository (no credit card required): [hyperglove.ai](https://hyperglove.ai)
- Inspect our MIT-licensed public client tooling:
  - [`hyperglove/hyperglove-action`](https://github.com/hyperglove/hyperglove-action) ([GitHub Marketplace `v1.0.0`](https://github.com/marketplace/actions/hyperglove-pr-verification)) — GitHub Action & offline receipt verifier
  - [`hyperglove/hyperglove-mcp-client`](https://github.com/hyperglove/hyperglove-mcp-client) — MCP client for Cursor, Claude Code, Codex, Windsurf, and Cline
  - [`hyperglove/hyperglove-sdk`](https://github.com/hyperglove/hyperglove-sdk) — Zero-dependency Python & TypeScript SDK

## License

[MIT](./LICENSE)

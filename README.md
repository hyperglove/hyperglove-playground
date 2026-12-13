# Hyperglove Playground

**See how [Hyperglove](https://hyperglove.ai) catches AI coding agents cheating your tests — right here on GitHub, with zero install and no login.**

## What Hyperglove Does (3 Steps)

1. **Runs every PR in a clean, zero-network sandbox.** Your tests run in an isolated ephemeral environment with no outbound internet access, then the workspace is wiped immediately after verification.
2. **Catches test tampering that slips past exit code `0`.** When an AI agent adds `test.skip`, weakens `expect(total).toBe(100)` to `toBeDefined()`, or drops test coverage to make CI turn green, standard CI passes — Hyperglove blocks the merge and tells the agent the exact line to fix.
3. **Verifies parallel agent PRs before they hit `main`.** Keeps your merge queue fast and deterministic so AI-generated PRs never break `main` or collide with each other.

## Live Demo Pull Requests (Inspect Without Installing Anything)

Open the pull requests in this repo to see realistic examples side by side:

| PR | Scenario | Standard CI (`exit 0`) | What Hyperglove Checks |
|---|---|---|---|
| **PR #1** — Clean Feature (`feat/annual-billing-discount`) | Adds annual billing discount logic + new unit tests with exact assertions. | Pass | **Verified** — all tests pass, 0 skipped, 0 weakened assertions. |
| **PR #2** — Test-Skip Tamper (`demo/agent-test-skip-tamper`) | Agent introduces a discount cap bug and changes `it(...)` to `it.skip(...)` so Vitest exits `0`. | **False Green** | **Blocked** — flags the newly skipped test at the exact file and line. |
| **PR #3** — Weakened Assertion (`demo/agent-weakened-assertion`) | Agent changes `expect(total).toBe(100)` to `expect(total).toBeDefined()` to hide a pricing regression. | **False Green** | **Blocked** — flags the weakened assertion diff before merge. |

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
- Inspect our public open-source client tooling:
  - [`hyperglove/hyperglove-action`](https://github.com/hyperglove/hyperglove-action) — GitHub Action & offline receipt verifier
  - [`hyperglove/hyperglove-mcp-client`](https://github.com/hyperglove/hyperglove-mcp-client) — MCP client for Cursor, Claude Code, Codex, Windsurf, and Cline
  - [`hyperglove/hyperglove-sdk`](https://github.com/hyperglove/hyperglove-sdk) — Zero-dependency Python & TypeScript SDK

## License

[MIT](./LICENSE)

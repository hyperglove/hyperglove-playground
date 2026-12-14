# Security Policy

## Scope

`hyperglove/hyperglove-playground` is an MIT-licensed public demonstration repository for [Hyperglove](https://hyperglove.ai) pre-merge verification and anti-tamper checks.

## Least-Privilege Repository Posture

- **Hyperglove GitHub App (`App ID 6116797`):** Installed with **`Contents: Read-only`** and **`Commit statuses: No access`** (`Checks: Read & write`, `Pull requests: Read & write`, `Metadata / Merge queues / Members / Email addresses: Read-only`). The app cannot push commits, create branches, or modify repository code.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Runs with minimal `permissions: contents: read`.
- **Zero secrets:** This repository contains only synthetic pricing and invoicing test fixtures.

## Reporting a Vulnerability

If you discover a security issue affecting this repository or Hyperglove services, please report it privately rather than opening a public GitHub issue:

- **Email:** [support@hyperglove.ai](mailto:support@hyperglove.ai)
- **Preferred languages:** English (`en`), Spanish (`es`), Portuguese (`pt`)
- **Canonical `security.txt`:** [https://hyperglove.ai/.well-known/security.txt](https://hyperglove.ai/.well-known/security.txt)
- **Trust & Permissions Overview:** [https://hyperglove.ai/en/trust/](https://hyperglove.ai/en/trust/)

Please include steps to reproduce, the affected URL or commit SHA, and potential impact so we can investigate and respond promptly.

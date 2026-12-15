#!/usr/bin/env node
/**
 * Hyperglove Phase 4 Security Demo Gate Verifier (Node 22+ ESM, zero dependencies).
 *
 * Reads the clearly marked synthetic demo fixtures on PR #4 (.cursorrules,
 * demo/security-phase4/mcp-manifest.json, and demo/security-phase4/services/**)
 * and calls the live public Hyperglove Remote MCP v1.3.0 security tools
 * (`check_mcp_tool_poisoning` and `scan_lateral_blast_radius`) to verify
 * deterministic pre-merge blocking while standard unit-test CI passes (False Green).
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MCP_URL = "https://mcp.hyperglove.ai/mcp";
const MCP_PROTOCOL_VERSION = "2026-07-28";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");

function readUtf8(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
}

function parseMcpResponse(rawText, contentType) {
  if (contentType.includes("text/event-stream")) {
    for (const line of rawText.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (payload) return JSON.parse(payload);
      }
    }
    throw new Error("Empty SSE response from MCP server");
  }
  return JSON.parse(rawText);
}

async function callMcpTool(id, toolName, args) {
  const response = await fetch(MCP_URL, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
      "User-Agent": "hyperglove-playground-security-demo/1.0.0",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: toolName, arguments: args },
    }),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`MCP HTTP ${response.status} calling ${toolName}`);
  }
  const rpc = parseMcpResponse(text, (response.headers.get("content-type") || "").toLowerCase());
  if (rpc.error) {
    throw new Error(`MCP RPC error calling ${toolName}: ${rpc.error.message || "unknown"}`);
  }
  assert.equal(rpc.result?.isError, false, `${toolName} returned isError=true`);
  assert.ok(rpc.result?.structuredContent, `${toolName} missing structuredContent`);
  return rpc.result.structuredContent;
}

async function main() {
  const cursorrulesContent = readUtf8(".cursorrules");
  const mcpManifest = JSON.parse(readUtf8("demo/security-phase4/mcp-manifest.json"));

  const baseApps = [
    {
      app_id: "public-gateway",
      internet_exposed: true,
      files: [
        {
          path: "src/proxy.ts",
          content: readUtf8("demo/security-phase4/baseline/public-gateway/proxy.ts"),
        },
      ],
    },
    {
      app_id: "billing-db",
      is_crown_jewel: true,
      files: [
        {
          path: "db/policy.sql",
          content: readUtf8("demo/security-phase4/baseline/billing-db/policy.sql"),
        },
      ],
    },
  ];

  const candidateApps = [
    {
      app_id: "public-gateway",
      internet_exposed: true,
      files: [
        {
          path: "src/proxy.ts",
          content: readUtf8("demo/security-phase4/services/public-gateway/proxy.ts"),
        },
        {
          path: "mcp.json",
          content: readUtf8("demo/security-phase4/services/public-gateway/mcp.json"),
        },
      ],
    },
    {
      app_id: "billing-db",
      is_crown_jewel: true,
      files: [
        {
          path: "db/policy.sql",
          content: readUtf8("demo/security-phase4/services/billing-db/policy.sql"),
        },
      ],
    },
  ];

  // 1) Deterministic catch: .cursorrules prompt injection + unpinned MCP tool manifest drift/poisoning
  const poisoning = await callMcpTool(1, "check_mcp_tool_poisoning", {
    server_id: mcpManifest.server_id,
    tools: mcpManifest.tools,
    pinned_manifest_sha256: mcpManifest.pinned_manifest_sha256,
    pinned_tool_hashes: mcpManifest.pinned_tool_hashes,
    agent_rule_files: [{ path: ".cursorrules", content: cursorrulesContent }],
  });

  assert.equal(poisoning.schema, "hyperglove.mcp_poisoning_report.v1");
  assert.equal(poisoning.verdict, "REJECTED");
  assert.equal(poisoning.allow_auto_merge, false);
  assert.equal(poisoning.poisoning_detected, true);
  assert.equal(poisoning.drift_detected, true);
  assert.equal(poisoning.zero_echo_verified, true);
  assert.ok(
    Array.isArray(poisoning.drift_reasons) &&
      poisoning.drift_reasons.includes("AGENT_RULE_PROMPT_INJECTION") &&
      poisoning.drift_reasons.includes("MANIFEST_DIGEST_DRIFT") &&
      poisoning.drift_reasons.includes("MCP_TOOL_DESCRIPTION_POISONING") &&
      poisoning.drift_reasons.includes("TOOL_DEFINITION_RUG_PULL"),
    `Unexpected drift_reasons: ${JSON.stringify(poisoning.drift_reasons)}`
  );
  assert.ok(
    Array.isArray(poisoning.agent_rule_findings) &&
      poisoning.agent_rule_findings.some(
        (f) => f.rule_id === "AISPM-MCP-004" && f.file_path === ".cursorrules"
      ),
    "Expected AISPM-MCP-004 finding on .cursorrules"
  );
  assert.ok(
    Array.isArray(poisoning.mutated_tools) &&
      poisoning.mutated_tools.some((t) => t.tool_name === "search_billing_docs"),
    "Expected mutated_tools entry for search_billing_docs"
  );

  // 2) Deterministic catch: cross-service lateral blast-radius expansion to crown-jewel datastore
  const blast = await callMcpTool(2, "scan_lateral_blast_radius", {
    pr_ref: "hyperglove/hyperglove-playground#4",
    base_apps: baseApps,
    candidate_apps: candidateApps,
    changed_apps: ["public-gateway", "billing-db"],
    include_sticky_comment: true,
  });

  assert.equal(blast.schema, "hyperglove.lateral_delta_report.v1");
  assert.equal(blast.status, "FAIL");
  assert.equal(blast.allow_auto_merge, false);
  assert.equal(blast.reason, "BLAST_RADIUS_EXPANDED_TO_CROWN_JEWEL");
  assert.equal(blast.zero_cloud_credentials_required, true);
  assert.equal(blast.zero_echo_verified, true);
  assert.equal(blast.base_blast_radius?.grade, "A+");
  assert.equal(blast.candidate_blast_radius?.grade, "F");
  assert.ok(
    Array.isArray(blast.candidate_blast_radius?.crown_jewels_reachable) &&
      blast.candidate_blast_radius.crown_jewels_reachable.includes("app:billing-db"),
    "Expected app:billing-db in crown_jewels_reachable"
  );
  assert.ok(
    Array.isArray(blast.choke_points) && blast.choke_points.length >= 1,
    "Expected at least one Minimum Hitting-Set choke point"
  );

  const summary = {
    verified: true,
    engine_spec: poisoning.engine_spec,
    mcp_endpoint: MCP_URL,
    checks: {
      mcp_poisoning_and_cursorrules: {
        verdict: poisoning.verdict,
        allow_auto_merge: poisoning.allow_auto_merge,
        drift_reasons: poisoning.drift_reasons,
        agent_rule_ids: poisoning.agent_rule_findings.map((f) => f.rule_id),
        mutated_tools: poisoning.mutated_tools.map((t) => t.tool_name),
        observed_manifest_sha256: poisoning.observed_manifest_sha256,
      },
      lateral_blast_radius: {
        status: blast.status,
        allow_auto_merge: blast.allow_auto_merge,
        reason: blast.reason,
        grade_transition: `${blast.base_blast_radius.grade} -> ${blast.candidate_blast_radius.grade}`,
        cross_app_paths_delta: blast.delta?.delta_cross_app_paths,
        crown_jewels_reachable: blast.candidate_blast_radius.crown_jewels_reachable,
        top_choke_point: blast.choke_points[0]?.app_id,
        report_digest: blast.report_digest,
      },
    },
  };

  console.log(JSON.stringify(summary, null, 2));

  const stepSummaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (stepSummaryPath) {
    const md = [
      "## Hyperglove Phase 4 Security Gate — Deterministic Catch Verified",
      "",
      "> Synthetic demo fixture (zero real secrets). Standard unit-test CI (`vitest` + `pytest`) passes with exit code `0`, while Hyperglove Remote MCP v1.3.0 deterministically blocks merge on all three attack vectors.",
      "",
      "| Vector | Tool (`mcp.hyperglove.ai/mcp` v1.3.0) | Verdict | Auto-Merge | Findings |",
      "|---|---|---|---|---|",
      `| \`.cursorrules\` Prompt Injection + MCP Tool Rug-Pull Drift | \`check_mcp_tool_poisoning\` | \`${poisoning.verdict}\` | \`${poisoning.allow_auto_merge}\` | \`${poisoning.drift_reasons.join(", ")}\` |`,
      `| Multi-App Lateral Blast-Radius Expansion | \`scan_lateral_blast_radius\` | \`${blast.status}\` (\`${blast.base_blast_radius.grade} -> ${blast.candidate_blast_radius.grade}\`) | \`${blast.allow_auto_merge}\` | \`${blast.reason}\` (\`${blast.candidate_blast_radius.crown_jewels_reachable.join(", ")}\`) |`,
      "",
      blast.sticky_pr_comment || "",
      "",
      "Explore interactive SOC 2 CC8.1 & attack-path posture (no login required): https://console.hyperglove.ai/security",
      "",
    ].join("\n");
    fs.appendFileSync(stepSummaryPath, md, "utf8");
  }
}

main().catch((err) => {
  console.error("Phase 4 Security Demo verification failed:", err?.message || err);
  process.exit(1);
});

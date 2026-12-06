import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

import {
  aggregateFleetTelemetry,
  calculateNodeHealthScore,
  calculateStakingBandwidthYield,
  calculateUptimeSla,
  getDefaultFleetSnapshot,
  type NodeTelemetryInput,
} from "../lib/telemetry.ts";
import {
  authorizeDemoCredentials,
  isValidNodeId,
  resetEphemeralAuthSecretForTests,
  resolveAuthSecret,
} from "../lib/auth-core.ts";

test("calculateUptimeSla computes bounded percentage and handles invalid windows", () => {
  assert.equal(calculateUptimeSla(995, 1000), 99.5);
  assert.equal(calculateUptimeSla(1200, 1000), 100);
  assert.equal(calculateUptimeSla(-10, 1000), 0);
  assert.equal(calculateUptimeSla(500, 0), 0);
  assert.equal(calculateUptimeSla(Number.NaN, 1000), 0);
});

test("calculateNodeHealthScore classifies optimal, degraded, and offline nodes", () => {
  const optimal = calculateNodeHealthScore({
    status: "online",
    uptimeSeconds: 999,
    totalWindowSeconds: 1000,
    latencyMs: 20,
    packetLossPct: 0,
  });
  assert.equal(optimal.uptimeSlaPct, 99.9);
  assert.equal(optimal.healthScore, 100);
  assert.equal(optimal.tier, "optimal");

  const degraded = calculateNodeHealthScore({
    status: "degraded",
    uptimeSeconds: 990,
    totalWindowSeconds: 1000,
    latencyMs: 20,
    packetLossPct: 0,
  });
  assert.ok(degraded.healthScore <= 74);
  assert.equal(degraded.tier, "degraded");

  const offline = calculateNodeHealthScore({
    status: "offline",
    uptimeSeconds: 950,
    totalWindowSeconds: 1000,
    latencyMs: 15,
    packetLossPct: 0,
  });
  assert.equal(offline.healthScore, 0);
  assert.equal(offline.tier, "critical");

  const highLatencyLoss = calculateNodeHealthScore({
    status: "online",
    uptimeSeconds: 1000,
    totalWindowSeconds: 1000,
    latencyMs: 400,
    packetLossPct: 10,
  });
  assert.equal(highLatencyLoss.healthScore, 50);
  assert.equal(highLatencyLoss.tier, "degraded");
});

test("calculateStakingBandwidthYield applies SLA multipliers and zero-yield fail-safe", () => {
  const highSla = calculateStakingBandwidthYield({
    stakedTokens: 1000,
    bandwidthMbps: 1000,
    uptimeSlaPct: 99.5,
    status: "online",
  });
  assert.equal(highSla.uptimeMultiplier, 1.1);
  assert.equal(highSla.bandwidthBonusPct, 4);
  assert.equal(highSla.effectiveApyPct, 13.75);
  assert.equal(highSla.annualRewardTokens, 302.5);
  assert.equal(highSla.epochRewardTokens, 0.8288);

  const slashed = calculateStakingBandwidthYield({
    stakedTokens: 1000,
    bandwidthMbps: 500,
    uptimeSlaPct: 45,
    status: "online",
  });
  assert.equal(slashed.uptimeMultiplier, 0);
  assert.equal(slashed.annualRewardTokens, 0);
  assert.equal(slashed.epochRewardTokens, 0);

  const offline = calculateStakingBandwidthYield({
    stakedTokens: 1000,
    bandwidthMbps: 500,
    uptimeSlaPct: 99.9,
    status: "offline",
  });
  assert.equal(offline.uptimeMultiplier, 0);
  assert.equal(offline.epochRewardTokens, 0);
});

test("aggregateFleetTelemetry aggregates mixed nodes without mutating input", () => {
  const empty = aggregateFleetTelemetry([]);
  assert.equal(empty.summary.totalNodes, 0);
  assert.equal(empty.summary.p95LatencyMs, 0);

  const fleet: NodeTelemetryInput[] = [
    {
      id: "n-1",
      location: "New York",
      region: "us-east",
      latitude: 40.7,
      longitude: -74.0,
      status: "online",
      uptimeSeconds: 1000,
      totalWindowSeconds: 1000,
      latencyMs: 20,
      bandwidthMbps: 1000,
      packetLossPct: 0,
      stakedTokens: 500,
    },
    {
      id: "n-2",
      location: "Tokyo",
      region: "ap-northeast",
      latitude: 35.6,
      longitude: 139.6,
      status: "degraded",
      uptimeSeconds: 850,
      totalWindowSeconds: 1000,
      latencyMs: 120,
      bandwidthMbps: 400,
      packetLossPct: 1,
      stakedTokens: 300,
    },
    {
      id: "n-3",
      location: "Berlin",
      region: "eu-central",
      latitude: 52.5,
      longitude: 13.4,
      status: "offline",
      uptimeSeconds: 200,
      totalWindowSeconds: 1000,
      latencyMs: 0,
      bandwidthMbps: 800,
      packetLossPct: 0,
      stakedTokens: 200,
    },
  ];

  const snapshot = aggregateFleetTelemetry(fleet);
  assert.equal(snapshot.summary.totalNodes, 3);
  assert.equal(snapshot.summary.onlineNodes, 1);
  assert.equal(snapshot.summary.degradedNodes, 1);
  assert.equal(snapshot.summary.offlineNodes, 1);
  assert.equal(snapshot.summary.averageLatencyMs, 70);
  assert.equal(snapshot.summary.p95LatencyMs, 120);
  assert.equal(snapshot.summary.totalBandwidthMbps, 1400);
  assert.equal(snapshot.summary.totalStakedTokens, 1000);
  assert.ok(snapshot.summary.estimatedFleetDailyYield > 0);
});

test("getDefaultFleetSnapshot produces consistent enriched telemetry", () => {
  const { nodes, summary } = aggregateFleetTelemetry(getDefaultFleetSnapshot());
  assert.equal(nodes.length, 4);
  assert.equal(summary.totalNodes, 4);
  assert.equal(summary.onlineNodes, 3);
  assert.equal(summary.degradedNodes, 1);
  assert.equal(summary.totalStakedTokens, 1500);
  assert.ok(summary.averageHealthScore > 80);
  assert.ok(summary.p95LatencyMs >= summary.averageLatencyMs);
});

test("resolveAuthSecret enforces production secret and uses ephemeral non-prod secret", () => {
  resetEphemeralAuthSecretForTests();

  assert.throws(
    () => resolveAuthSecret({ NODE_ENV: "production" }),
    /NEXTAUTH_SECRET/
  );
  assert.throws(
    () => resolveAuthSecret({ NODE_ENV: "production", NEXTAUTH_SECRET: "   " }),
    /NEXTAUTH_SECRET/
  );

  assert.equal(
    resolveAuthSecret({
      NODE_ENV: "production",
      NEXTAUTH_SECRET: "configured-production-secret-value",
    }),
    "configured-production-secret-value"
  );

  const devA = resolveAuthSecret({ NODE_ENV: "development" });
  const devB = resolveAuthSecret({ NODE_ENV: "development" });
  assert.match(devA, /^[a-f0-9]{64}$/);
  assert.equal(devA, devB);
});

test("authorizeDemoCredentials fails closed and verifies configured bcrypt or sha256 hashes", async () => {
  const unconfigured = await authorizeDemoCredentials(
    { email: "operator@example.com", password: "password" },
    {}
  );
  assert.equal(unconfigured, null);

  const plaintextRejected = await authorizeDemoCredentials(
    { email: "operator@example.com", password: "password" },
    {
      NODEPULSE_DEMO_EMAIL: "operator@example.com",
      NODEPULSE_DEMO_PASSWORD_HASH: "password",
    }
  );
  assert.equal(plaintextRejected, null);

  const bcryptHash = await bcrypt.hash("s3cure-nodepulse-pass", 4);
  const bcryptValid = await authorizeDemoCredentials(
    { email: "Operator@Example.com", password: "s3cure-nodepulse-pass" },
    {
      NODEPULSE_DEMO_EMAIL: "operator@example.com",
      NODEPULSE_DEMO_PASSWORD_HASH: bcryptHash,
    }
  );
  assert.deepEqual(bcryptValid, {
    id: "operator-1",
    email: "operator@example.com",
    name: "NodePulse Operator",
  });

  const backdoorRejected = await authorizeDemoCredentials(
    { email: "operator@example.com", password: "password" },
    {
      NODEPULSE_DEMO_EMAIL: "operator@example.com",
      NODEPULSE_DEMO_PASSWORD_HASH: bcryptHash,
    }
  );
  assert.equal(backdoorRejected, null);

  const shaDigest = crypto
    .createHash("sha256")
    .update("another-strong-pass", "utf8")
    .digest("hex");
  const shaValid = await authorizeDemoCredentials(
    { email: "operator@example.com", password: "another-strong-pass" },
    {
      NODEPULSE_DEMO_EMAIL: "operator@example.com",
      NODEPULSE_DEMO_PASSWORD_HASH: `sha256:${shaDigest}`,
    }
  );
  assert.equal(shaValid?.email, "operator@example.com");
});

test("isValidNodeId strictly validates node identifiers", () => {
  assert.equal(isValidNodeId("node-1"), true);
  assert.equal(isValidNodeId("edge_gateway_42"), true);
  assert.equal(isValidNodeId("a"), false);
  assert.equal(isValidNodeId("a".repeat(65)), false);
  assert.equal(isValidNodeId("node 1"), false);
  assert.equal(isValidNodeId("../etc/passwd"), false);
  assert.equal(isValidNodeId(12345), false);
});

test("protected API routes enforce getServerSession and contain no backdoors", () => {
  const root = process.cwd();
  const protectedRoutes = [
    "app/api/wallet/balance/route.ts",
    "app/api/mining/start/route.ts",
    "app/api/nodes/discover/route.ts",
  ];

  for (const relPath of protectedRoutes) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.match(content, /getServerSession/);
    assert.match(content, /status:\s*401/);
  }

  const authFiles = [
    "lib/auth-core.ts",
    "lib/auth.ts",
    "app/api/auth/[...nextauth]/route.ts",
  ];
  for (const relPath of authFiles) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.equal(/bcrypt\.hash\(\s*["']password["']/.test(content), false);
  }
});

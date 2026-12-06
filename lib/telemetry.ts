export type NodeStatus = "online" | "degraded" | "offline";
export type HealthTier = "optimal" | "healthy" | "degraded" | "critical";

export interface NodeTelemetryInput {
  id: string;
  location: string;
  region: string;
  latitude: number;
  longitude: number;
  status: NodeStatus;
  uptimeSeconds: number;
  totalWindowSeconds: number;
  latencyMs: number;
  bandwidthMbps: number;
  packetLossPct: number;
  stakedTokens: number;
}

export interface NodeHealthMetrics {
  uptimeSlaPct: number;
  healthScore: number;
  tier: HealthTier;
}

export interface YieldEstimateInput {
  stakedTokens: number;
  bandwidthMbps: number;
  uptimeSlaPct: number;
  status?: NodeStatus;
  baseApyPct?: number;
  epochsPerYear?: number;
}

export interface YieldEstimate {
  effectiveApyPct: number;
  annualRewardTokens: number;
  epochRewardTokens: number;
  uptimeMultiplier: number;
  bandwidthBonusPct: number;
}

export interface EnrichedNode extends NodeTelemetryInput, NodeHealthMetrics {
  estimatedDailyYield: number;
  effectiveApyPct: number;
}

export interface FleetSummary {
  totalNodes: number;
  onlineNodes: number;
  degradedNodes: number;
  offlineNodes: number;
  averageHealthScore: number;
  averageUptimeSlaPct: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  totalBandwidthMbps: number;
  totalStakedTokens: number;
  estimatedFleetDailyYield: number;
  weightedEffectiveApyPct: number;
}

export interface FleetTelemetrySnapshot {
  nodes: EnrichedNode[];
  summary: FleetSummary;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes uptime SLA percentage (0..100) over a measurement window.
 */
export function calculateUptimeSla(
  uptimeSeconds: number,
  totalWindowSeconds: number
): number {
  if (
    !Number.isFinite(uptimeSeconds) ||
    !Number.isFinite(totalWindowSeconds) ||
    totalWindowSeconds <= 0 ||
    uptimeSeconds <= 0
  ) {
    return 0;
  }

  return roundTo(clamp((uptimeSeconds / totalWindowSeconds) * 100, 0, 100), 2);
}

/**
 * Computes a weighted DePIN node health score (0..100) from uptime SLA (50%),
 * latency (30%, ideal <= 25ms, zero at >= 300ms), and packet loss (20%, zero at >= 5%).
 */
export function calculateNodeHealthScore(
  input: Pick<
    NodeTelemetryInput,
    "status" | "uptimeSeconds" | "totalWindowSeconds" | "latencyMs" | "packetLossPct"
  >
): NodeHealthMetrics {
  const uptimeSlaPct = calculateUptimeSla(
    input.uptimeSeconds,
    input.totalWindowSeconds
  );

  if (input.status === "offline") {
    return {
      uptimeSlaPct,
      healthScore: 0,
      tier: "critical",
    };
  }

  const safeLatency = Number.isFinite(input.latencyMs)
    ? Math.max(0, input.latencyMs)
    : 300;
  const safePacketLoss = Number.isFinite(input.packetLossPct)
    ? clamp(input.packetLossPct, 0, 100)
    : 100;

  const uptimeScore = (uptimeSlaPct / 100) * 50;
  const latencyScore = clamp(1 - (safeLatency - 25) / 275, 0, 1) * 30;
  const packetScore = clamp(1 - safePacketLoss / 5, 0, 1) * 20;

  let healthScore = roundTo(uptimeScore + latencyScore + packetScore, 1);
  if (input.status === "degraded") {
    healthScore = Math.min(healthScore, 74);
  }

  let tier: HealthTier = "critical";
  if (healthScore >= 90) {
    tier = "optimal";
  } else if (healthScore >= 75) {
    tier = "healthy";
  } else if (healthScore >= 50) {
    tier = "degraded";
  }

  return {
    uptimeSlaPct,
    healthScore,
    tier,
  };
}

/**
 * Estimates staking + bandwidth yield (effective APY and per-epoch rewards).
 * Nodes that are offline or below 50% uptime SLA earn zero rewards.
 */
export function calculateStakingBandwidthYield(
  input: YieldEstimateInput
): YieldEstimate {
  const stakedTokens =
    Number.isFinite(input.stakedTokens) && input.stakedTokens > 0
      ? input.stakedTokens
      : 0;
  const bandwidthMbps =
    Number.isFinite(input.bandwidthMbps) && input.bandwidthMbps > 0
      ? input.bandwidthMbps
      : 0;
  const uptimeSlaPct = Number.isFinite(input.uptimeSlaPct)
    ? clamp(input.uptimeSlaPct, 0, 100)
    : 0;
  const baseApyPct =
    Number.isFinite(input.baseApyPct) && (input.baseApyPct ?? 0) >= 0
      ? (input.baseApyPct as number)
      : 8.5;
  const epochsPerYear =
    Number.isFinite(input.epochsPerYear) && (input.epochsPerYear ?? 0) >= 1
      ? Math.floor(input.epochsPerYear as number)
      : 365;

  let uptimeMultiplier = 0;
  if (input.status !== "offline") {
    if (uptimeSlaPct >= 99) {
      uptimeMultiplier = 1.1;
    } else if (uptimeSlaPct >= 90) {
      uptimeMultiplier = 1.0;
    } else if (uptimeSlaPct >= 50) {
      uptimeMultiplier = roundTo((uptimeSlaPct - 50) / 40, 4);
    }
  }

  const bandwidthBonusPct = roundTo(clamp((bandwidthMbps / 1000) * 4, 0, 6), 2);
  const effectiveApyPct = roundTo(
    (baseApyPct + bandwidthBonusPct) * uptimeMultiplier,
    2
  );

  const stakingAnnual = stakedTokens * (effectiveApyPct / 100);
  const bandwidthAnnual = bandwidthMbps * 0.15 * uptimeMultiplier;
  const annualRewardTokens = roundTo(stakingAnnual + bandwidthAnnual, 4);
  const epochRewardTokens = roundTo(annualRewardTokens / epochsPerYear, 4);

  return {
    effectiveApyPct,
    annualRewardTokens,
    epochRewardTokens,
    uptimeMultiplier,
    bandwidthBonusPct,
  };
}

/**
 * Aggregates node-level telemetry and computes fleet-wide health, latency (mean & p95),
 * bandwidth, stake, and daily epoch reward metrics.
 */
export function aggregateFleetTelemetry(
  nodes: readonly NodeTelemetryInput[]
): FleetTelemetrySnapshot {
  if (nodes.length === 0) {
    return {
      nodes: [],
      summary: {
        totalNodes: 0,
        onlineNodes: 0,
        degradedNodes: 0,
        offlineNodes: 0,
        averageHealthScore: 0,
        averageUptimeSlaPct: 0,
        averageLatencyMs: 0,
        p95LatencyMs: 0,
        totalBandwidthMbps: 0,
        totalStakedTokens: 0,
        estimatedFleetDailyYield: 0,
        weightedEffectiveApyPct: 0,
      },
    };
  }

  const enrichedNodes: EnrichedNode[] = nodes.map((node) => {
    const health = calculateNodeHealthScore(node);
    const yieldEstimate = calculateStakingBandwidthYield({
      stakedTokens: node.stakedTokens,
      bandwidthMbps: node.status === "offline" ? 0 : node.bandwidthMbps,
      uptimeSlaPct: health.uptimeSlaPct,
      status: node.status,
    });

    return {
      ...node,
      ...health,
      estimatedDailyYield: yieldEstimate.epochRewardTokens,
      effectiveApyPct: yieldEstimate.effectiveApyPct,
    };
  });

  const onlineNodes = enrichedNodes.filter((n) => n.status === "online").length;
  const degradedNodes = enrichedNodes.filter((n) => n.status === "degraded").length;
  const offlineNodes = enrichedNodes.filter((n) => n.status === "offline").length;

  const averageHealthScore = roundTo(
    enrichedNodes.reduce((sum, n) => sum + n.healthScore, 0) / enrichedNodes.length,
    1
  );
  const averageUptimeSlaPct = roundTo(
    enrichedNodes.reduce((sum, n) => sum + n.uptimeSlaPct, 0) / enrichedNodes.length,
    2
  );

  const reachableLatencies = enrichedNodes
    .filter((n) => n.status !== "offline" && Number.isFinite(n.latencyMs) && n.latencyMs >= 0)
    .map((n) => n.latencyMs)
    .sort((a, b) => a - b);

  const averageLatencyMs =
    reachableLatencies.length > 0
      ? roundTo(
          reachableLatencies.reduce((sum, ms) => sum + ms, 0) /
            reachableLatencies.length,
          1
        )
      : 0;

  const p95LatencyMs =
    reachableLatencies.length > 0
      ? roundTo(
          reachableLatencies[
            Math.min(
              reachableLatencies.length - 1,
              Math.ceil(0.95 * reachableLatencies.length) - 1
            )
          ],
          1
        )
      : 0;

  const totalBandwidthMbps = roundTo(
    enrichedNodes.reduce(
      (sum, n) => sum + (n.status === "offline" ? 0 : Math.max(0, n.bandwidthMbps)),
      0
    ),
    1
  );

  const totalStakedTokens = roundTo(
    enrichedNodes.reduce((sum, n) => sum + Math.max(0, n.stakedTokens), 0),
    2
  );

  const estimatedFleetDailyYield = roundTo(
    enrichedNodes.reduce((sum, n) => sum + n.estimatedDailyYield, 0),
    4
  );

  const weightedEffectiveApyPct =
    totalStakedTokens > 0
      ? roundTo(
          enrichedNodes.reduce(
            (sum, n) => sum + n.effectiveApyPct * Math.max(0, n.stakedTokens),
            0
          ) / totalStakedTokens,
          2
        )
      : 0;

  return {
    nodes: enrichedNodes,
    summary: {
      totalNodes: enrichedNodes.length,
      onlineNodes,
      degradedNodes,
      offlineNodes,
      averageHealthScore,
      averageUptimeSlaPct,
      averageLatencyMs,
      p95LatencyMs,
      totalBandwidthMbps,
      totalStakedTokens,
      estimatedFleetDailyYield,
      weightedEffectiveApyPct,
    },
  };
}

const DEFAULT_FLEET_WINDOW_SECONDS = 30 * 24 * 60 * 60;

/**
 * Deterministic baseline PoP fleet snapshot used by authenticated API routes
 * and dashboard telemetry previews.
 */
export function getDefaultFleetSnapshot(): NodeTelemetryInput[] {
  return [
    {
      id: "node-1",
      location: "New York",
      region: "us-east",
      latitude: 40.7128,
      longitude: -74.006,
      status: "online",
      uptimeSeconds: 2_587_680,
      totalWindowSeconds: DEFAULT_FLEET_WINDOW_SECONDS,
      latencyMs: 18,
      bandwidthMbps: 920,
      packetLossPct: 0.05,
      stakedTokens: 500,
    },
    {
      id: "node-2",
      location: "Los Angeles",
      region: "us-west",
      latitude: 34.0522,
      longitude: -118.2437,
      status: "online",
      uptimeSeconds: 2_570_400,
      totalWindowSeconds: DEFAULT_FLEET_WINDOW_SECONDS,
      latencyMs: 26,
      bandwidthMbps: 780,
      packetLossPct: 0.12,
      stakedTokens: 400,
    },
    {
      id: "node-3",
      location: "London",
      region: "eu-west",
      latitude: 51.5074,
      longitude: -0.1278,
      status: "online",
      uptimeSeconds: 2_561_760,
      totalWindowSeconds: DEFAULT_FLEET_WINDOW_SECONDS,
      latencyMs: 31,
      bandwidthMbps: 840,
      packetLossPct: 0.08,
      stakedTokens: 350,
    },
    {
      id: "node-4",
      location: "Tokyo",
      region: "ap-northeast",
      latitude: 35.6895,
      longitude: 139.6917,
      status: "degraded",
      uptimeSeconds: 2_419_200,
      totalWindowSeconds: DEFAULT_FLEET_WINDOW_SECONDS,
      latencyMs: 88,
      bandwidthMbps: 540,
      packetLossPct: 0.65,
      stakedTokens: 250,
    },
  ];
}

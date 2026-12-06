import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { getAuthOptions } from "@/lib/auth";
import {
  aggregateFleetTelemetry,
  getDefaultFleetSnapshot,
} from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(getAuthOptions());
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { summary } = aggregateFleetTelemetry(getDefaultFleetSnapshot());
  const stakedBalance = summary.totalStakedTokens;
  const pendingEpochRewards = Number(
    (summary.estimatedFleetDailyYield * 3.5).toFixed(4)
  );
  const balance = Number((stakedBalance + pendingEpochRewards).toFixed(4));
  const projectedAnnualYield = Number(
    (summary.estimatedFleetDailyYield * 365).toFixed(2)
  );

  return NextResponse.json({
    balance,
    currency: "NPL",
    stakedBalance,
    pendingEpochRewards,
    projectedDailyYield: summary.estimatedFleetDailyYield,
    projectedAnnualYield,
    weightedEffectiveApyPct: summary.weightedEffectiveApyPct,
    fleetHealthScore: summary.averageHealthScore,
  });
}

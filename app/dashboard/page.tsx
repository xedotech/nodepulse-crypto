"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Activity, Cpu, Network, Shield, Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DailyCaptcha } from "@/components/DailyCaptcha";
import { NodeMap } from "@/components/NodeMap";
import type { EnrichedNode, FleetSummary } from "@/lib/telemetry";

interface WalletSnapshot {
  balance: number;
  currency: string;
  stakedBalance: number;
  pendingEpochRewards: number;
  projectedDailyYield: number;
  projectedAnnualYield: number;
  weightedEffectiveApyPct: number;
  fleetHealthScore: number;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isConnected, setIsConnected] = useState(false);
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [nodes, setNodes] = useState<EnrichedNode[]>([]);
  const [summary, setSummary] = useState<FleetSummary | null>(null);
  const [wallet, setWallet] = useState<WalletSnapshot | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status !== "authenticated") {
      return;
    }

    const lastVerification = localStorage.getItem("lastCaptchaVerification");
    const now = Date.now();
    if (
      !lastVerification ||
      now - Number.parseInt(lastVerification, 10) > 24 * 60 * 60 * 1000
    ) {
      setShowCaptcha(true);
    }

    fetch("/api/nodes/discover")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.nodes)) {
          setNodes(data.nodes);
          setSummary(data.summary ?? null);
        }
      })
      .catch((error) => console.error("Error fetching nodes:", error));

    fetch("/api/wallet/balance")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.balance === "number") {
          setWallet(data);
        }
      })
      .catch((error) => console.error("Error fetching balance:", error));
  }, [status, router]);

  const handleCaptchaVerify = () => {
    setShowCaptcha(false);
    localStorage.setItem("lastCaptchaVerification", Date.now().toString());
  };

  const handleConnect = async () => {
    setActionError("");
    if (!isConnected) {
      try {
        const response = await fetch("/api/mining/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nodeId: "node-1" }),
        });
        const data = await response.json();
        if (response.ok && data.success) {
          setIsConnected(true);
        } else {
          setActionError(data.error ?? "Failed to start node telemetry.");
        }
      } catch {
        setActionError("Network error while activating node.");
      }
    } else {
      setIsConnected(false);
    }
  };

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading operator session...
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold mb-1">
              NodePulse Crypto Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {session?.user?.email ?? "Operator"} — DePIN fleet
              telemetry &amp; yield monitor
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={isConnected ? "destructive" : "default"}
              onClick={handleConnect}
            >
              {isConnected ? "Disconnect" : "Connect Node"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              Sign Out
            </Button>
          </div>
        </header>

        {actionError && (
          <div className="mb-4 text-sm text-red-500" role="alert">
            {actionError}
          </div>
        )}

        {showCaptcha && (
          <div className="mb-8">
            <DailyCaptcha onVerify={handleCaptchaVerify} />
          </div>
        )}

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Primary Node Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div className="flex items-center gap-4">
                  <Shield className="w-8 h-8 text-primary" />
                  <div>
                    <div className="font-medium">Local Relay (node-1)</div>
                    <div className="text-sm text-muted-foreground">
                      {isConnected ? "Connected" : "Standby"}
                    </div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="font-medium">Fleet SLA</div>
                    <div className="text-sm text-muted-foreground">
                      {summary ? `${summary.averageUptimeSlaPct}%` : "—"}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Fleet Health Score</span>
                    <span>
                      {summary ? `${summary.averageHealthScore} / 100` : "0 / 100"}
                    </span>
                  </div>
                  <Progress value={summary ? summary.averageHealthScore : 0} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div id="wallet" className="grid gap-6 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Wallet</CardTitle>
                <Wallet className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {wallet ? `${wallet.balance} ${wallet.currency}` : "—"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Pending: {wallet ? `${wallet.pendingEpochRewards} ${wallet.currency}` : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Fleet</CardTitle>
                <Network className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary ? `${summary.onlineNodes}/${summary.totalNodes} Online` : `${nodes.length} Nodes`}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Bandwidth: {summary ? `${summary.totalBandwidthMbps} Mbps` : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Latency (Mean / P95)</CardTitle>
                <Activity className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary ? `${summary.averageLatencyMs} ms` : "—"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  P95: {summary ? `${summary.p95LatencyMs} ms` : "—"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Yield Rate</CardTitle>
                <Cpu className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {wallet ? `${wallet.weightedEffectiveApyPct}% APY` : "—"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Daily: {wallet ? `${wallet.projectedDailyYield} ${wallet.currency}` : "—"}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card id="network">
            <CardHeader>
              <CardTitle>Network Map &amp; Node Telemetry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <NodeMap nodes={nodes} />
              {nodes.length > 0 && (
                <div className="grid gap-3 md:grid-cols-2">
                  {nodes.map((node) => (
                    <div
                      key={node.id}
                      className="border rounded-md p-3 flex items-center justify-between text-sm"
                    >
                      <div>
                        <div className="font-medium">
                          {node.location} ({node.id})
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {node.region} · {node.latencyMs}ms · {node.bandwidthMbps} Mbps
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">
                          Health {node.healthScore} ({node.tier})
                        </div>
                        <div className="text-xs text-muted-foreground">
                          SLA {node.uptimeSlaPct}% · {node.estimatedDailyYield} NPL/day
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

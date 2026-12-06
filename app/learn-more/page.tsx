import Link from "next/link";

export default function LearnMorePage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background px-6">
      <div className="bg-card border p-8 rounded-md shadow-lg max-w-lg w-full">
        <h1 className="text-2xl font-semibold mb-4">About NodePulse Crypto</h1>
        <p className="text-sm text-muted-foreground mb-4">
          NodePulse Crypto is an open-source DePIN operator dashboard and pure
          TypeScript telemetry toolkit for monitoring decentralized network nodes,
          measuring uptime SLAs, tracking p95 latency, and modeling staking and
          bandwidth epoch yields.
        </p>
        <ul className="text-sm text-muted-foreground space-y-2 mb-6 list-disc pl-5">
          <li>Fail-closed NextAuth v4 JWT sessions backed by environment-configured credentials.</li>
          <li>Protected API routes for wallet yield snapshots, fleet discovery, and node activation.</li>
          <li>Pure, tested telemetry module in <code>lib/telemetry.ts</code>.</li>
        </ul>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90"
          >
            Operator Sign In
          </Link>
          <Link
            href="/"
            className="border border-input px-4 py-2 rounded-md text-sm font-medium hover:bg-secondary"
          >
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}

# NodePulse Crypto

**NodePulse Crypto** is a hardened Next.js 14 DePIN (Decentralized Physical Infrastructure Network) operator dashboard and pure TypeScript telemetry toolkit. It models node uptime SLAs, weighted health scores, p95 latency, bandwidth capacity, and staking/epoch reward yields behind session-authenticated API endpoints.

## Features

- **DePIN Telemetry Engine (`lib/telemetry.ts`)**:
  - **Uptime SLA Calculation**: Bounded uptime percentage over arbitrary measurement windows.
  - **Node Health Scoring**: Weighted 0–100 score combining uptime SLA (50%), RTT latency (30%), and packet loss (20%), with automatic `optimal` / `healthy` / `degraded` / `critical` tiering.
  - **Staking & Bandwidth Yield Modeling**: Calculates effective APY, uptime SLA multipliers (1.1x boost at >= 99% SLA, zero-yield fail-safe below 50% or offline), bandwidth bonuses, annual projections, and daily epoch payouts.
  - **Fleet Aggregation**: Computes mean and p95 reachable latency, online/degraded/offline counts, aggregate bandwidth, staked balances, and weighted effective APY.
- **Hardened Authentication (`lib/auth-core.ts`, `lib/auth.ts`)**:
  - NextAuth v4 JWT sessions with `SessionProvider` wired in `app/layout.tsx`.
  - Fail-closed credential verification against `NODEPULSE_DEMO_EMAIL` and `NODEPULSE_DEMO_PASSWORD_HASH` (bcrypt or `sha256:<hex>`).
  - Production enforcement of `NEXTAUTH_SECRET` (throws if missing in `NODE_ENV=production`; ephemeral per-process secret in local development).
- **Protected API Routes**:
  - `GET /api/nodes/discover` — Authenticated fleet snapshot & summary metrics.
  - `GET /api/wallet/balance` — Authenticated staked balance, pending rewards, and yield projections.
  - `POST /api/mining/start` — Authenticated node activation with strict `nodeId` validation (`/^[a-zA-Z0-9_-]{2,64}$/`).

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env.local` (never commit `.env*` files other than `.env.example`):

```bash
cp .env.example .env.local
```

Generate a cryptographically random `NEXTAUTH_SECRET` (32+ bytes) and a bcrypt hash for `NODEPULSE_DEMO_PASSWORD_HASH`:

```bash
node -e "console.log('NEXTAUTH_SECRET=' + require('crypto').randomBytes(32).toString('base64'))"
node -e "console.log('NODEPULSE_DEMO_PASSWORD_HASH=' + require('bcryptjs').hashSync('replace-with-strong-password', 12))"
```

Populate `.env.local`:

```dotenv
NEXTAUTH_SECRET=<generated-secret>
NEXTAUTH_URL=http://localhost:3000
NODEPULSE_DEMO_EMAIL=operator@example.com
NODEPULSE_DEMO_PASSWORD_HASH=<bcrypt-hash>
```

### 3. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and sign in at `/login`.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Security

See [SECURITY.md](./SECURITY.md) for the security architecture and secret-rotation advisory.

## License

MIT — see [LICENSE](./LICENSE).

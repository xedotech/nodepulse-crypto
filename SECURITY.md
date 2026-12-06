# Security Policy

## Secret Rotation Advisory

An earlier private development revision of this repository contained a tracked `.env` file. Before making this repository public, `.env` was deleted, ignored in `.gitignore`, and purged from Git history via an orphan squash onto `main`.

If you ever cloned or forked an earlier private snapshot, or reused any values from an old `.env` file:

1. **Rotate `NEXTAUTH_SECRET` immediately** with a fresh cryptographically random 32+ byte secret (`openssl rand -base64 32`).
2. **Rotate operator credentials** (`NODEPULSE_DEMO_EMAIL` and `NODEPULSE_DEMO_PASSWORD_HASH`) and invalidate active JWT sessions.
3. **Revoke and regenerate** any external service keys or tokens that may have been stored in earlier local environments.

## Security Architecture

- **Fail-Closed Authentication**: NextAuth credentials verify strictly against `NODEPULSE_DEMO_EMAIL` and a bcrypt (`$2a$`/`$2b$`/`$2y$`) or `sha256:<hex>` digest in `NODEPULSE_DEMO_PASSWORD_HASH`. Unconfigured environments return `null` and deny access.
- **No Hardcoded Secrets**: `resolveAuthSecret` requires `NEXTAUTH_SECRET` in production (`NODE_ENV === "production"`) and throws if unset. Non-production development uses a per-process ephemeral random value.
- **Session-Protected APIs**: `/api/nodes/discover`, `/api/wallet/balance`, and `/api/mining/start` enforce `getServerSession(getAuthOptions())` and return `401 Unauthorized` when unauthenticated.
- **Input Validation**: `/api/mining/start` validates `nodeId` against `/^[a-zA-Z0-9_-]{2,64}$/` and rejects malformed payloads with HTTP `400`.

## Reporting a Vulnerability

Please do not open public GitHub issues for sensitive security vulnerabilities. Contact the repository maintainer privately via GitHub Security Advisories or email listed on the maintainer's GitHub profile with reproduction steps and impact details.

# Stellar Networks & Deployment Guide

## Network Overview

Dongle can be deployed on multiple Stellar networks. This guide explains the differences and deployment procedures.

## Available Networks

### 1. Public Testnet

**Purpose:** Development, testing, staging environments

**Network Details:**
```
Name:                 Stellar Public Testnet
Network Passphrase:   Test SDF Network ; September 2015
Horizon URL:          https://horizon-testnet.stellar.org
Soroban RPC URL:      https://soroban-testnet.stellar.org:443
ChainID:              Test SDF Network ; September 2015
```

**Characteristics:**
- Reset every 3 months (deletes all data)
- Unlimited free XLM via Friendbot
- Same protocol as mainnet
- Lower stakes for testing

**Configuration:**
```env
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org:443
NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT=C...testnet...
NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT=C...testnet...
NEXT_PUBLIC_VERIFICATION_REGISTRY_CONTRACT=C...testnet...
```

**Use Cases:**
- Local development
- Feature testing
- Bug reproduction
- Performance testing
- Staging deployments
- Contract upgrades testing

### 2. Public Mainnet

**Purpose:** Production environment for real users

**Network Details:**
```
Name:                 Public Global Stellar Network
Network Passphrase:   Public Global Stellar Network ; September 2015
Horizon URL:          https://horizon.stellar.org
Soroban RPC URL:      https://soroban-mainnet.stellar.org:443
ChainID:              Public Global Stellar Network ; September 2015
```

**Characteristics:**
- Permanent, immutable data
- Real XLM and assets have monetary value
- Production-grade security required
- All transactions are irreversible
- Real users and real stakes

**Configuration:**
```env
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-mainnet.stellar.org:443
NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE=Public Global Stellar Network ; September 2015
NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT=C...mainnet...
NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT=C...mainnet...
NEXT_PUBLIC_VERIFICATION_REGISTRY_CONTRACT=C...mainnet...
```

**Requirements:**
- Code security audit completed
- 2+ weeks testnet validation
- Load testing successful
- Incident response plan documented
- Monitoring and alerts configured
- Legal/compliance review completed

## Deployment Workflow

### Phase 1: Local Development (Testnet)

```bash
# Install dependencies
pnpm install

# Configure testnet environment
cp .env.example .env.local
# Edit .env.local with testnet contract addresses

# Start dev server
pnpm dev

# Access at http://localhost:3000
```

**Testing Focus:**
- Feature functionality
- UI/UX workflows
- Wallet integration
- Contract calls

### Phase 2: Testnet Deployment

```bash
# Build for testnet
pnpm build

# Set testnet environment variables
export NODE_ENV=production
export NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"

# Deploy to staging server
pnpm start

# Run smoke tests
pnpm preview:smoke
```

**Testing Duration:** 2-4 weeks minimum

**Test Scenarios:**
- 100+ concurrent users
- Contract edge cases
- Error handling
- Recovery procedures
- Fee calculations
- Verification workflow end-to-end
- Review spam prevention
- Performance under load

**Success Criteria:**
- 99.5% uptime
- <2s response time (p95)
- 0 critical bugs found
- All features working as designed
- Admin functions tested thoroughly

### Phase 3: Mainnet Preparation

**Pre-launch Checklist:**

```
Infrastructure:
  [ ] Vercel/hosting provider configured
  [ ] SSL/TLS certificates installed
  [ ] CDN configured for static assets
  [ ] Database backup strategy documented
  [ ] Disaster recovery plan tested
  [ ] Monitoring alerts configured
  [ ] Rate limiting configured

Security:
  [ ] OWASP top 10 vulnerabilities checked
  [ ] Dependency audit passing
  [ ] Contract code audited by third party
  [ ] Security headers configured (CSP, X-Frame-Options, etc.)
  [ ] Secrets management reviewed
  [ ] No hardcoded production values in code

Operations:
  [ ] Incident response team assigned
  [ ] On-call rotation established
  [ ] Documentation complete and accessible
  [ ] Runbooks for common issues created
  [ ] Stakeholder communication plan ready
  [ ] Rollback procedure tested

Legal:
  [ ] Terms of Service finalized
  [ ] Privacy Policy drafted and reviewed
  [ ] Disclaimer about blockchain risks included
  [ ] Regulatory review completed (if required)
  [ ] Insurance considerations addressed
```

### Phase 4: Mainnet Deployment

```bash
# Final pre-deployment check
pnpm validate:env
pnpm lint
pnpm typecheck
pnpm test

# Build production bundle
pnpm build

# Deploy to production
# (varies by platform - Vercel, AWS, etc.)

# Verify deployment
pnpm preview:smoke --url https://dongle.app

# Monitor for first 24 hours
# Check logs, error rates, user feedback
```

**Post-Launch:**
- Monitor 24/7 for first week
- Be ready to rollback if critical issues found
- Gather user feedback
- Optimize based on real-world usage

## Network Selection Logic

```typescript
// In your app configuration
const getNetworkConfig = () => {
  const env = process.env.NODE_ENV;
  
  if (env === 'production') {
    return {
      network: 'Public Global Stellar Network ; September 2015',
      rpc: 'https://soroban-mainnet.stellar.org:443',
      type: 'mainnet',
      feeMultiplier: 1,
    };
  } else {
    return {
      network: 'Test SDF Network ; September 2015',
      rpc: 'https://soroban-testnet.stellar.org:443',
      type: 'testnet',
      feeMultiplier: 1,
    };
  }
};
```

## Network Status Monitoring

### Testnet Status
Check at: https://status.stellar.org/

**Maintenance Windows:**
- Typically announced 1 week in advance
- Usually 1-2 hours duration
- Testnet reset scheduled quarterly

### Mainnet Status
Check at: https://status.stellar.org/

**SLA:** 99.9% uptime commitment from Stellar Development Foundation

## Fee Structure by Network

### Testnet (Free)
- Base fee: 100 stroops = 0.00001 XLM
- Unlimited free XLM via Friendbot (10,000 XLM per account per day)
- No real-world cost

### Mainnet (Real Value)
- Base fee: 100 stroops = 0.00001 XLM
- Verification request: 50 XLM (~$2.50 USD at current rates)
- Review submission: network fees only (~0.00001 XLM)
- Project registration: network fees only (~0.00001 XLM)

**XLM Price Reference:**
- Current price: https://www.coingecko.com/en/coins/stellar/
- Fee estimates: Updated monthly in `/api/fee-estimates`

## Testnet Faucet (Friendbot)

Fund testnet accounts for free:

```bash
# Option 1: Web UI
curl "https://friendbot.stellar.org/?addr=GBNZILSTVQSRDYWIBT3CKA5NTO33JONVCY3NXTTEN6Z3MDK47QGBSOG"

# Option 2: Freighter Extension
1. Open Freighter settings
2. Network: Select "Testnet"
3. Click "Create Account" or use Friendbot link

# Option 3: Programmatic
import axios from 'axios';

await axios.post('https://friendbot.stellar.org/', null, {
  params: { addr: publicKey }
});
```

## Switching Networks in Production

If you need to switch from testnet to mainnet:

1. **Deploy new contract instances** to mainnet
2. **Update environment variables** in production
3. **Notify users** of migration plan
4. **Provide migration path** for existing data
5. **Monitor closely** for first 24 hours
6. **Keep testnet running** as staging environment

**Risk Mitigation:**
- Maintain both testnet and mainnet environments
- Use feature flags to toggle between networks
- Gradual rollout: beta testers first, then wider audience

## Monitoring Network Health

Track these metrics:

```typescript
// Network health indicators
{
  rpc_latency: number;        // RPC response time (ms)
  block_time: number;          // Average block confirmation time (s)
  pending_transactions: number; // Backlog of unconfirmed txs
  network_load: percentage;     // Network utilization
  error_rate: percentage;       // Failed transaction rate
}
```

**Alerts:**
- RPC latency > 5 seconds: Investigate
- Error rate > 1%: Review recent changes
- Block time > 5 seconds: Network congestion likely
- Network down: Activate incident response

## Rollback Procedure

If critical issues found on mainnet:

```bash
# 1. Update environment to point to testnet
NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
NEXT_PUBLIC_SOROBAN_RPC_URL="https://soroban-testnet.stellar.org:443"

# 2. Redeploy immediately
pnpm build && pnpm deploy

# 3. Notify users
# Post status update, inform of issue and rollback

# 4. Post-mortem
# Investigate root cause
# Fix issue
# Re-test thoroughly on testnet
# Plan for re-deployment
```

## Network Troubleshooting

### "Network Passphrase Mismatch"
```
Error: Transaction signature verification failed
Reason: Network passphrase in Freighter doesn't match NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE
Solution: Ensure Freighter network matches environment variable
```

### "RPC Connection Failed"
```
Error: Failed to connect to Soroban RPC
Reason: RPC endpoint unreachable or down
Solution: 
  1. Check status.stellar.org
  2. Try alternative RPC endpoint
  3. Check network connectivity
```

### "Insufficient Network Load"
```
Error: Transaction failed: Insufficient balance
Reason: Account has insufficient XLM for fees
Solution:
  - Testnet: Use Friendbot to fund account
  - Mainnet: Send XLM to account
```

## Resources

- **Stellar Documentation:** https://developers.stellar.org/
- **Soroban Documentation:** https://soroban.stellar.org/
- **Network Status:** https://status.stellar.org/
- **Stellar Expert (Testnet):** https://testnet.stellar.expert/
- **Stellar Expert (Mainnet):** https://stellar.expert/
- **Friendbot Faucet:** https://friendbot.stellar.org/
- **Horizon API Reference:** https://developers.stellar.org/api/

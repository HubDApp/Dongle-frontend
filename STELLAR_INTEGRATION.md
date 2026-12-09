# Stellar Integration Guide

## Overview

Dongle is built on the Stellar blockchain using Soroban smart contracts. This guide explains how the application integrates with Stellar and how to interact with the blockchain.

## Stellar Basics

Stellar is a blockchain platform designed for fast, low-cost payments and smart contract execution through Soroban. Dongle uses Stellar to:

- Store project listings on-chain via the Project Registry Contract
- Record community reviews and ratings via the Review Registry Contract
- Track project verification status via the Verification Registry Contract
- Manage verification fees through the Fee Manager Contract

## Key Concepts

### Accounts & Wallets

Every user on Dongle has a Stellar account represented by a public key (starting with 'G'). The Freighter wallet extension manages private keys securely in the browser.

**Example Public Key:** `GBNZILSTVQSRDYWIBT3CKA5NTO33JONVCY3NXTTEN6Z3MDK47QGBSOG`

### Transactions

All write operations (submitting reviews, requesting verification, admin actions) are submitted as Soroban contract calls that must be signed by the user's wallet.

**Transaction Flow:**
1. User initiates an action (e.g., submit review)
2. Frontend builds the contract call
3. Freighter prompts user to sign
4. Signed transaction is submitted to Soroban RPC
5. Transaction is confirmed on-chain
6. Frontend refreshes to display updated state

### Smart Contracts

Dongle uses four main Soroban contracts (addresses configured via environment variables):

**Project Registry Contract**
- Stores project metadata (name, description, category, links)
- Functions: register_project(), update_project(), get_project()
- Authorization: Project owner only

**Review Registry Contract**
- Stores user reviews and ratings (1-5 stars)
- Functions: submit_review(), update_review(), get_reviews()
- Authorization: Any connected wallet

**Verification Registry Contract**
- Tracks verification status (pending, verified, rejected, suspended)
- Functions: request_verification(), approve_verification(), reject_verification()
- Authorization: Admin-only for approval/rejection

**Fee Manager Contract**
- Handles verification request fees
- Functions: pay_verification_fee(), get_fee_amount()
- Authorization: Any user (fee required in XLM or USDC)

## Environment Variables

Configure these variables in `.env.local` to point to your Stellar network and contracts:

```env
# Soroban Contract Addresses (56 chars, start with 'C')
NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT=C...
NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT=C...
NEXT_PUBLIC_VERIFICATION_REGISTRY_CONTRACT=C...

# Stellar Network
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org:443
NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE=Test SDF Network ; September 2015

# For mainnet deployment:
# NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-mainnet.stellar.org:443
# NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE=Public Global Stellar Network ; September 2015
```

## Wallet Setup

### Using Freighter

1. Install the Freighter browser extension from https://www.freighter.app/
2. Create a new Stellar account or import an existing one
3. For testnet development, switch to **Testnet** in Freighter settings
4. Fund your account using [Friendbot](https://friendbot.stellar.org/) with 10,000 XLM

### Connecting to Dongle

1. Navigate to http://localhost:3000
2. Click "Connect Wallet" button
3. Approve the connection request in Freighter
4. Your public key will appear in the UI

## Common Operations

### Submitting a Review

```
1. Navigate to project page
2. Click "Leave a Review"
3. Select 1-5 stars
4. Enter optional comment
5. Click "Submit Review"
6. Approve transaction in Freighter
7. Wait for confirmation (~5-10 seconds)
```

### Requesting Project Verification

```
1. Go to project settings (if owner)
2. Click "Request Verification"
3. Attach evidence documents (links or IPFS CIDs)
4. Pay verification fee (amount varies, shown at submit)
5. Approve transaction in Freighter
6. Wait for admin review
```

### Admin Actions

For verified admins (configured in `NEXT_PUBLIC_ADMIN_ALLOWLIST`):

```
1. Navigate to Admin Dashboard (/admin)
2. View pending verification requests
3. Review evidence and project details
4. Approve, reject, or request more information
5. Transaction automatically submitted on-chain
```

## Technical Integration

### Stellar SDK Usage

```typescript
import { Client } from "stellar-sdk";

const client = new Client({
  serverURL: process.env.NEXT_PUBLIC_SOROBAN_RPC_URL,
  allowHttp: false,
});

// Read contract data
const data = await client.getContractData(contractId);

// Submit contract invocation (requires wallet signature)
const result = await invokeContract(contractCall, wallet);
```

### Freighter Integration

```typescript
import * as freighter from "@stellar/freighter-api";

// Check wallet connection
const isConnected = await freighter.isConnected();

// Get public key
const publicKey = await freighter.getPublicKey();

// Sign transaction
const signedTx = await freighter.signTransaction(
  tx.toXDR(),
  networkPassphrase
);
```

### Contract Invocation

All contract calls follow this pattern:

```typescript
const contractCall = new SorobanRpc.Contract(contractId).methods
  .method_name(param1, param2)
  .simulate(simulationOptions);

const result = await client.submitTransaction(signedTx);
```

## Testnet vs Mainnet

### Testnet (Development)

- **Network:** `https://soroban-testnet.stellar.org:443`
- **Passphrase:** `Test SDF Network ; September 2015`
- **Funding:** Use [Friendbot](https://friendbot.stellar.org/)
- **Reset:** Testnet data is periodically reset
- **Use Case:** Development, testing, staging

### Mainnet (Production)

- **Network:** `https://soroban-mainnet.stellar.org:443`
- **Passphrase:** `Public Global Stellar Network ; September 2015`
- **Funding:** Requires real XLM or USDC
- **Cost:** Real fees apply
- **Use Case:** Production deployment, real users

## Troubleshooting

### "Network mismatch"
Ensure Freighter's selected network matches `NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE`.

### "Insufficient balance"
Fund your testnet account via Friendbot or add mainnet funds for production.

### "Contract not found"
Verify contract addresses are deployed on the selected network.

### "Transaction rejected"
Check transaction details and ensure you have permission to perform the action.

## Security Considerations

- Never expose private keys or seed phrases
- Always verify contract addresses before transactions
- Review transaction details in Freighter before signing
- Use testnet for development, never test with mainnet funds initially
- Verify IPFS content integrity via CID validation
- Keep your Freighter extension updated

## Resources

- **Stellar Documentation:** https://developers.stellar.org/
- **Soroban Docs:** https://soroban.stellar.org/
- **Freighter Docs:** https://docs.freighter.app/
- **Stellar Expert (Testnet):** https://testnet.stellar.expert/
- **Stellar Expert (Mainnet):** https://stellar.expert/
- **Friendbot (Testnet Faucet):** https://friendbot.stellar.org/

## Next Steps

1. Set up Freighter with a testnet account
2. Configure environment variables for testnet
3. Run `pnpm dev` to start the development server
4. Connect your wallet and explore the application
5. Submit test reviews and projects
6. Monitor transactions on [Stellar Expert](https://testnet.stellar.expert/)

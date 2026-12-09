# Stellar SDK Integration Guide

## Overview

Dongle uses the Stellar SDK to interact with the Soroban runtime and smart contracts. This guide explains how to use the SDK within the Dongle codebase.

## Installation

The Stellar SDK is already included in `package.json`:

```json
{
  "dependencies": {
    "stellar-sdk": "^11.3.0",
    "@stellar/freighter-api": "^6.0.1"
  }
}
```

## Basic Setup

### Initialize the Soroban Client

```typescript
// lib/stellar/client.ts
import { SorobanRpc } from 'stellar-sdk';

export const initializeSorobanClient = () => {
  const rpcUrl = process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || 
    'https://soroban-testnet.stellar.org:443';
  
  return new SorobanRpc.Server(rpcUrl);
};

export const sorobanClient = initializeSorobanClient();
```

### Get Network Configuration

```typescript
// lib/stellar/network.ts
import { Networks } from 'stellar-sdk';

export const getNetworkConfig = () => {
  const passphrase = process.env.NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE ||
    'Test SDF Network ; September 2015';
  
  return {
    passphrase,
    isMainnet: passphrase.includes('Public Global'),
    isTestnet: passphrase.includes('Test SDF'),
  };
};
```

## Working with Contracts

### Reading Contract Data (No Signature Required)

```typescript
// services/stellar/read-contract.ts
import { Contract, SorobanRpc } from 'stellar-sdk';
import { sorobanClient } from '@/lib/stellar/client';

export async function readContractData<T>(
  contractId: string,
  methodName: string,
  args: any[] = []
): Promise<T> {
  try {
    const contract = new Contract(contractId);
    
    const result = await sorobanClient.simulateTransaction(
      new SorobanRpc.ContractInvoke({
        contract,
        method: methodName,
        args,
      })
    );
    
    return result.results?.[0] as T;
  } catch (error) {
    console.error(`Failed to read contract data: ${error}`);
    throw error;
  }
}

// Usage
const projectData = await readContractData(
  projectRegistryContractId,
  'get_project',
  [projectId]
);
```

### Writing to Contracts (Requires Wallet Signature)

```typescript
// services/stellar/write-contract.ts
import { 
  Account, 
  Contract, 
  Operation,
  TransactionBuilder,
  FeeBumpTransaction,
  SorobanRpc
} from 'stellar-sdk';
import * as freighter from '@stellar/freighter-api';
import { sorobanClient } from '@/lib/stellar/client';
import { getNetworkConfig } from '@/lib/stellar/network';

export async function invokeContractMethod(
  contractId: string,
  methodName: string,
  args: any[],
  sourceAccount: Account
): Promise<string> {
  try {
    const { passphrase } = getNetworkConfig();
    const contract = new Contract(contractId);
    
    // Build the contract invocation
    let tx = new TransactionBuilder(sourceAccount, {
      fee: '100',
      networkPassphrase: passphrase,
    })
      .addOperation(
        Operation.invokeHostFunction({
          func: contract.call(methodName, ...args),
          auth: [],
        })
      )
      .setTimeout(30)
      .build();
    
    // Simulate the transaction
    const sim = await sorobanClient.simulateTransaction(tx);
    
    if (SorobanRpc.isSimulationSuccess(sim)) {
      // Add simulation result to tx
      tx = SorobanRpc.assembleTransaction(tx, sim).build();
    } else if (SorobanRpc.isSimulationError(sim)) {
      throw new Error(`Simulation error: ${sim.error}`);
    }
    
    // Sign with Freighter
    const xdr = tx.toXDR();
    const signedXdr = await freighter.signTransaction(xdr, passphrase);
    const signedTx = TransactionBuilder.fromXDR(signedXdr, passphrase);
    
    // Submit to network
    const response = await sorobanClient.sendTransaction(signedTx);
    
    // Poll for transaction completion
    return await pollTransactionStatus(response.id);
  } catch (error) {
    console.error(`Failed to invoke contract method: ${error}`);
    throw error;
  }
}

async function pollTransactionStatus(txId: string): Promise<string> {
  const maxAttempts = 60;
  let attempts = 0;
  
  while (attempts < maxAttempts) {
    const result = await sorobanClient.getTransaction(txId);
    
    if (result.status === 'SUCCESS') {
      return result.resultMetaXdr || '';
    } else if (result.status === 'FAILED') {
      throw new Error('Transaction failed on network');
    } else if (result.status === 'NOT_FOUND') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }
  }
  
  throw new Error('Transaction confirmation timeout');
}

// Usage
const userAccount = new Account(publicKey, sequence);
const txResult = await invokeContractMethod(
  projectRegistryContractId,
  'register_project',
  [
    {
      name: 'My DApp',
      category: 'DeFi',
      website: 'https://myapp.stellar.com',
      // ... other fields
    }
  ],
  userAccount
);
```

## Wallet Integration with Freighter

### Checking Connection Status

```typescript
// services/stellar/wallet.ts
import * as freighter from '@stellar/freighter-api';

export async function checkWalletConnection(): Promise<boolean> {
  try {
    return await freighter.isConnected();
  } catch {
    return false;
  }
}
```

### Getting Public Key

```typescript
export async function getWalletPublicKey(): Promise<string> {
  if (!(await freighter.isConnected())) {
    throw new Error('Wallet not connected');
  }
  
  try {
    return await freighter.getPublicKey();
  } catch (error) {
    console.error('Failed to get public key:', error);
    throw error;
  }
}
```

### Getting Account Sequence

```typescript
export async function getAccountSequence(publicKey: string): Promise<number> {
  try {
    const account = await sorobanClient.getAccount(publicKey);
    return parseInt(account.sequence, 10);
  } catch (error) {
    console.error('Failed to get account sequence:', error);
    throw error;
  }
}
```

### Signing Transactions

```typescript
export async function signTransaction(
  tx: Transaction | FeeBumpTransaction
): Promise<string> {
  if (!(await freighter.isConnected())) {
    throw new Error('Wallet not connected');
  }
  
  try {
    const { passphrase } = getNetworkConfig();
    return await freighter.signTransaction(tx.toXDR(), passphrase);
  } catch (error) {
    console.error('User rejected transaction:', error);
    throw error;
  }
}
```

## Service Layer Examples

### Project Service

```typescript
// services/stellar/project.service.ts
import { readContractData, invokeContractMethod } from './contract';
import { getWalletPublicKey, getAccountSequence } from './wallet';
import { Account } from 'stellar-sdk';

export const projectService = {
  async getProject(projectId: string) {
    return readContractData(
      process.env.NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT!,
      'get_project',
      [projectId]
    );
  },
  
  async getAllProjects() {
    return readContractData(
      process.env.NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT!,
      'get_all_projects',
      []
    );
  },
  
  async registerProject(projectData: any) {
    const publicKey = await getWalletPublicKey();
    const sequence = await getAccountSequence(publicKey);
    const sourceAccount = new Account(publicKey, (sequence - 1).toString());
    
    return invokeContractMethod(
      process.env.NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT!,
      'register_project',
      [projectData],
      sourceAccount
    );
  },
};
```

### Review Service

```typescript
// services/stellar/review.service.ts
export const reviewService = {
  async getProjectReviews(projectId: string) {
    return readContractData(
      process.env.NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT!,
      'get_project_reviews',
      [projectId]
    );
  },
  
  async getAverageRating(projectId: string) {
    return readContractData(
      process.env.NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT!,
      'get_average_rating',
      [projectId]
    );
  },
  
  async submitReview(projectId: string, rating: number, comment: string) {
    const publicKey = await getWalletPublicKey();
    const sequence = await getAccountSequence(publicKey);
    const sourceAccount = new Account(publicKey, (sequence - 1).toString());
    
    return invokeContractMethod(
      process.env.NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT!,
      'submit_review',
      [projectId, rating, comment],
      sourceAccount
    );
  },
};
```

## Error Handling

```typescript
// lib/stellar/errors.ts
export class StellarError extends Error {
  constructor(
    public code: string,
    message: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'StellarError';
  }
}

export class NetworkError extends StellarError {
  constructor(message: string, originalError?: Error) {
    super('NETWORK_ERROR', message, originalError);
  }
}

export class WalletError extends StellarError {
  constructor(message: string, originalError?: Error) {
    super('WALLET_ERROR', message, originalError);
  }
}

export class ContractError extends StellarError {
  constructor(message: string, originalError?: Error) {
    super('CONTRACT_ERROR', message, originalError);
  }
}

// Usage
try {
  const tx = await invokeContractMethod(...);
} catch (error) {
  if (error.message.includes('Network')) {
    throw new NetworkError('Failed to connect to Soroban RPC', error);
  } else if (error.message.includes('signature')) {
    throw new WalletError('User rejected transaction', error);
  } else {
    throw new ContractError('Contract execution failed', error);
  }
}
```

## TypeScript Types

```typescript
// types/stellar.ts
export interface StellarAccount {
  publicKey: string;
  balance: string;
  sequence: string;
  nativeBalance: string;
}

export interface ContractInvocation {
  contractId: string;
  methodName: string;
  args: any[];
  auth?: any[];
}

export interface TransactionResult {
  id: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  resultXdr?: string;
  error?: string;
}

export type NetworkType = 'testnet' | 'mainnet';
```

## Best Practices

1. **Always use environment variables** for contract IDs and RPC URLs
2. **Validate contract addresses** before invocation (56 chars starting with 'C')
3. **Use try-catch** for all SDK operations
4. **Poll for transaction status** rather than fire-and-forget
5. **Cache read-only data** when possible (5-10 minute TTL)
6. **Handle network errors gracefully** with user-friendly messages
7. **Never hardcode private keys** - always use Freighter for signing
8. **Test thoroughly on testnet** before mainnet deployment
9. **Monitor gas costs** for contract calls
10. **Log all contract interactions** for debugging

## Testing

```typescript
// __tests__/stellar/contract.test.ts
import { readContractData } from '@/services/stellar/contract';

describe('Stellar Contract Operations', () => {
  it('should read project data from contract', async () => {
    const project = await readContractData(
      process.env.NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT!,
      'get_project',
      ['test-project-id']
    );
    
    expect(project).toBeDefined();
    expect(project.name).toBeTruthy();
  });
});
```

## Performance Optimization

```typescript
// lib/stellar/cache.ts
import NodeCache from 'node-cache';

const contractCache = new NodeCache({ stdTTL: 300 }); // 5 minutes

export async function cachedReadContract<T>(
  cacheKey: string,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = contractCache.get<T>(cacheKey);
  if (cached) return cached;
  
  const data = await fetcher();
  contractCache.set(cacheKey, data);
  return data;
}
```

## References

- **Stellar SDK Docs:** https://developers.stellar.org/docs
- **Soroban Docs:** https://soroban.stellar.org/
- **GitHub (stellar-sdk):** https://github.com/stellar/js-stellar-sdk
- **API Reference:** https://js-stellar-sdk.readthedocs.io/

/**
 * Smart Contract Service
 * 
 * Handles Soroban contract invocations including both
 * read-only and write operations with error handling.
 */

import { 
  Contract,
  SorobanRpc,
  TransactionBuilder,
  Account,
  Operation,
  xdr,
} from 'stellar-sdk';
import { getSorobanClient } from '@/lib/stellar/client';
import { getNetworkConfig, getContractAddresses, isValidContractId } from '@/lib/stellar/network';
import { signTransaction } from './wallet.service';

/**
 * Contract invocation result
 */
export interface ContractResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  transactionId?: string;
}

/**
 * Validate contract address before invocation
 */
function validateContractAddress(contractId: string): void {
  if (!contractId) {
    throw new Error('Contract ID is required');
  }

  if (!isValidContractId(contractId)) {
    throw new Error(`Invalid contract ID format: ${contractId}`);
  }
}

/**
 * Read-only contract invocation (no signature required)
 * Used for querying contract state without modifying it
 */
export async function readContract<T = any>(
  contractId: string,
  methodName: string,
  args: xdr.ScVal[] = []
): Promise<ContractResult<T>> {
  try {
    validateContractAddress(contractId);

    const client = getSorobanClient();
    const contract = new Contract(contractId);

    // Build the read-only invocation
    const readInvocation = contract.call(methodName, ...args);

    // Simulate the transaction
    const response = await client.simulateTransaction(
      new SorobanRpc.ContractInvoke({
        contract,
        method: methodName,
        args,
      })
    );

    if (SorobanRpc.isSimulationError(response)) {
      throw new Error(`Contract simulation error: ${response.error}`);
    }

    if (SorobanRpc.isSimulationSuccess(response)) {
      const result = response.results?.[0];
      return {
        success: true,
        data: result as unknown as T,
      };
    }

    throw new Error('Unexpected simulation response');
  } catch (error) {
    console.error(`Error reading contract ${contractId}.${methodName}:`, error);
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Write contract invocation (requires wallet signature)
 * Used for contract state modifications
 */
export async function writeContract<T = any>(
  contractId: string,
  methodName: string,
  args: xdr.ScVal[] = [],
  sourceAccount: Account
): Promise<ContractResult<T>> {
  try {
    validateContractAddress(contractId);

    const client = getSorobanClient();
    const { passphrase } = getNetworkConfig();
    const contract = new Contract(contractId);

    // Build the transaction
    let tx = new TransactionBuilder(sourceAccount, {
      fee: '100', // stroops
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
    const sim = await client.simulateTransaction(tx);

    if (SorobanRpc.isSimulationError(sim)) {
      throw new Error(`Simulation error: ${sim.error}`);
    }

    if (!SorobanRpc.isSimulationSuccess(sim)) {
      throw new Error('Unexpected simulation response');
    }

    // Assemble the transaction with simulation data
    tx = SorobanRpc.assembleTransaction(tx, sim).build();

    // Sign the transaction with wallet
    const signedXdr = await signTransaction(tx);

    // Parse signed transaction
    const signedTx = TransactionBuilder.fromXDR(signedXdr, passphrase);

    // Submit to network
    const response = await client.sendTransaction(signedTx);

    // Poll for completion
    const result = await pollTransactionStatus(response.id);

    return {
      success: true,
      data: result as unknown as T,
      transactionId: response.id,
    };
  } catch (error) {
    console.error(
      `Error writing to contract ${contractId}.${methodName}:`,
      error
    );
    return {
      success: false,
      error: String(error),
    };
  }
}

/**
 * Poll transaction status until confirmed or failed
 */
async function pollTransactionStatus(
  txId: string,
  maxAttempts: number = 60
): Promise<string | null> {
  const client = getSorobanClient();
  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const result = await client.getTransaction(txId);

      if (result.status === 'SUCCESS') {
        return result.resultMetaXdr || null;
      } else if (result.status === 'FAILED') {
        throw new Error('Transaction failed on network');
      }
      // STATUS_PENDING or unknown - wait and retry
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        // Transaction not yet indexed, wait and retry
        await new Promise((resolve) => setTimeout(resolve, 1000));
        attempts++;
        continue;
      }
      throw error;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
    attempts++;
  }

  throw new Error('Transaction confirmation timeout');
}

/**
 * Get contract addresses from configuration
 */
export function getActiveContracts() {
  const addresses = getContractAddresses();

  return {
    projectRegistry: {
      id: addresses.projectRegistry,
      name: 'Project Registry',
      description: 'Stores project listings and metadata',
    },
    reviewRegistry: {
      id: addresses.reviewRegistry,
      name: 'Review Registry',
      description: 'Stores user reviews and ratings',
    },
    verificationRegistry: {
      id: addresses.verificationRegistry,
      name: 'Verification Registry',
      description: 'Manages project verification status',
    },
  };
}

/**
 * Verify all contracts are properly configured
 */
export function verifyContractConfiguration(): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const contracts = getActiveContracts();

  Object.values(contracts).forEach((contract) => {
    if (!contract.id) {
      issues.push(`${contract.name} is not configured`);
    } else if (!isValidContractId(contract.id)) {
      issues.push(`${contract.name} has invalid contract ID`);
    }
  });

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Error handling for contract operations
 */
export function parseContractError(error: any): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error) {
    if (error.message.includes('not found')) {
      return 'Contract not found on network';
    }
    if (error.message.includes('insufficient')) {
      return 'Insufficient funds for transaction';
    }
    if (error.message.includes('timeout')) {
      return 'Transaction confirmation timeout';
    }
    return error.message;
  }

  return 'Unknown contract error';
}

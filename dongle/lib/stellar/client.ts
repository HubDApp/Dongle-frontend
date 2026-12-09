/**
 * Soroban RPC Client Initialization
 * 
 * This module initializes and exports a configured Soroban RPC client
 * that handles all blockchain communication for Dongle.
 */

import { SorobanRpc } from 'stellar-sdk';

/**
 * Get the Soroban RPC URL from environment or use default testnet
 */
function getSorobanRpcUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ||
    'https://soroban-testnet.stellar.org:443'
  );
}

/**
 * Initialize the Soroban RPC Client
 * This client handles all communication with the Stellar blockchain
 */
export function initializeSorobanClient(): SorobanRpc.Server {
  const rpcUrl = getSorobanRpcUrl();
  
  if (!rpcUrl) {
    throw new Error('NEXT_PUBLIC_SOROBAN_RPC_URL is not configured');
  }

  try {
    return new SorobanRpc.Server(rpcUrl, {
      timeout: 30000, // 30 second timeout
      allowHttp: false, // Require HTTPS for production
    });
  } catch (error) {
    console.error('Failed to initialize Soroban client:', error);
    throw error;
  }
}

/**
 * Singleton instance of the Soroban client
 * Reused across the application to maintain connection pooling
 */
let sorobanClientInstance: SorobanRpc.Server | null = null;

/**
 * Get or create the Soroban client singleton
 */
export function getSorobanClient(): SorobanRpc.Server {
  if (!sorobanClientInstance) {
    sorobanClientInstance = initializeSorobanClient();
  }
  return sorobanClientInstance;
}

/**
 * Export the client for direct use
 */
export const sorobanClient = getSorobanClient();

/**
 * Health check - verify RPC connection is working
 */
export async function checkRpcHealth(): Promise<boolean> {
  try {
    const client = getSorobanClient();
    const latestLedger = await client.getLatestLedger();
    return !!latestLedger;
  } catch (error) {
    console.error('RPC health check failed:', error);
    return false;
  }
}

/**
 * Get current network information
 */
export async function getNetworkInfo() {
  try {
    const client = getSorobanClient();
    const ledger = await client.getLatestLedger();
    
    return {
      ledgerSeq: ledger.sequence,
      ledgerCloseTime: ledger.closedAt,
      protocolVersion: ledger.protocolVersion,
    };
  } catch (error) {
    console.error('Failed to get network info:', error);
    throw error;
  }
}

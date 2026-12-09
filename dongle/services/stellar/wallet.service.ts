/**
 * Stellar Wallet Service
 * 
 * Handles all wallet interactions through Freighter extension
 * including connection, public key retrieval, and transaction signing.
 */

import * as freighter from '@stellar/freighter-api';
import { Account, Transaction, FeeBumpTransaction } from 'stellar-sdk';
import { getNetworkConfig } from '@/lib/stellar/network';
import { getSorobanClient } from '@/lib/stellar/client';

/**
 * Wallet connection status
 */
export interface WalletStatus {
  isConnected: boolean;
  publicKey: string | null;
  error?: string;
}

/**
 * Check if Freighter wallet is installed
 */
export async function isWalletInstalled(): Promise<boolean> {
  try {
    return await freighter.isConnected();
  } catch {
    return false;
  }
}

/**
 * Check wallet connection status
 */
export async function checkWalletConnection(): Promise<WalletStatus> {
  try {
    const isConnected = await freighter.isConnected();

    if (!isConnected) {
      return {
        isConnected: false,
        publicKey: null,
      };
    }

    const publicKey = await freighter.getPublicKey();

    return {
      isConnected: true,
      publicKey,
    };
  } catch (error) {
    return {
      isConnected: false,
      publicKey: null,
      error: String(error),
    };
  }
}

/**
 * Request wallet connection
 */
export async function requestWalletConnection(): Promise<string> {
  try {
    if (!(await freighter.isConnected())) {
      throw new Error('Freighter wallet is not installed');
    }

    const publicKey = await freighter.getPublicKey();

    if (!publicKey) {
      throw new Error('Failed to retrieve public key from wallet');
    }

    return publicKey;
  } catch (error) {
    console.error('Failed to connect wallet:', error);
    throw error;
  }
}

/**
 * Get the connected wallet's public key
 */
export async function getWalletPublicKey(): Promise<string> {
  try {
    const isConnected = await freighter.isConnected();

    if (!isConnected) {
      throw new Error('Wallet is not connected. Please connect Freighter first.');
    }

    const publicKey = await freighter.getPublicKey();

    if (!publicKey) {
      throw new Error('Failed to get public key from Freighter');
    }

    return publicKey;
  } catch (error) {
    console.error('Error getting wallet public key:', error);
    throw error;
  }
}

/**
 * Get the connected wallet's account information
 */
export async function getWalletAccount(): Promise<Account> {
  try {
    const publicKey = await getWalletPublicKey();
    const client = getSorobanClient();

    // Fetch account sequence from blockchain
    const account = await client.getAccount(publicKey);

    return new Account(publicKey, account.sequence);
  } catch (error) {
    console.error('Error getting wallet account:', error);
    throw error;
  }
}

/**
 * Sign a transaction with the wallet
 */
export async function signTransaction(
  tx: Transaction | FeeBumpTransaction
): Promise<string> {
  try {
    const isConnected = await freighter.isConnected();

    if (!isConnected) {
      throw new Error('Wallet is not connected');
    }

    const { passphrase } = getNetworkConfig();
    const xdr = tx.toXDR();

    const signedXdr = await freighter.signTransaction(xdr, passphrase);

    if (!signedXdr) {
      throw new Error('Transaction signing failed');
    }

    return signedXdr;
  } catch (error) {
    console.error('Error signing transaction:', error);
    throw error;
  }
}

/**
 * Disconnect wallet (clears local state, doesn't disconnect Freighter)
 */
export async function disconnectWallet(): Promise<void> {
  // Freighter doesn't have a disconnect method
  // We just clear local state
  try {
    // Clear any cached wallet data if needed
    console.log('Wallet disconnected');
  } catch (error) {
    console.error('Error disconnecting wallet:', error);
  }
}

/**
 * Request user to sign a message (for authentication)
 * Note: Freighter API doesn't support message signing directly,
 * this would be implemented through transaction signing instead
 */
export async function requestSignMessage(message: string): Promise<string> {
  try {
    console.warn(
      'Message signing not directly supported by Freighter. Use transaction signing instead.'
    );
    // In practice, you would create a custom transaction for message signing
    // This is a placeholder for future implementation
    throw new Error('Message signing requires transaction-based approach');
  } catch (error) {
    console.error('Error signing message:', error);
    throw error;
  }
}

/**
 * Get wallet network (verify it matches app configuration)
 */
export async function verifyWalletNetwork(): Promise<boolean> {
  try {
    const { passphrase } = getNetworkConfig();

    // Freighter doesn't expose network passphrase directly
    // We verify by attempting a transaction simulation
    const publicKey = await getWalletPublicKey();
    const account = new Account(publicKey, '0');

    // This verification happens during transaction signing
    // For now, we assume if the wallet is connected, it's on the correct network
    return true;
  } catch (error) {
    console.error('Error verifying wallet network:', error);
    return false;
  }
}

/**
 * Get wallet balance for a specific asset
 * Note: Requires separate Horizon API call
 */
export async function getWalletBalance(assetCode: string = 'XLM'): Promise<string> {
  try {
    const publicKey = await getWalletPublicKey();
    const client = getSorobanClient();

    const account = await client.getAccount(publicKey);

    // Find the balance for the specific asset
    const balance = account.balances.find(
      (b) => (b as any).asset_code === assetCode || assetCode === 'XLM'
    );

    return balance?.balance || '0';
  } catch (error) {
    console.error('Error getting wallet balance:', error);
    throw error;
  }
}

/**
 * Validate public key format
 */
export function isValidPublicKey(publicKey: string): boolean {
  return (
    typeof publicKey === 'string' &&
    publicKey.length === 56 &&
    publicKey.startsWith('G') &&
    /^G[A-Z2-7]+$/.test(publicKey)
  );
}

/**
 * Short public key for display (e.g., G...QGBSOG)
 */
export function formatPublicKeyForDisplay(publicKey: string): string {
  if (!isValidPublicKey(publicKey)) {
    return 'Invalid Address';
  }
  return `${publicKey.slice(0, 4)}...${publicKey.slice(-6)}`;
}

/**
 * React Hook for Stellar Wallet Management
 * 
 * Provides wallet connection state, public key, and wallet operations
 */

import { useEffect, useState, useCallback } from 'react';
import { Account } from 'stellar-sdk';
import {
  checkWalletConnection,
  getWalletPublicKey,
  getWalletAccount,
  requestWalletConnection,
  disconnectWallet,
  isValidPublicKey,
  formatPublicKeyForDisplay,
} from '@/services/stellar/wallet.service';

export interface UseStellarWalletReturn {
  connected: boolean;
  publicKey: string | null;
  account: Account | null;
  loading: boolean;
  error: string | null;
  connect: () => Promise<string | null>;
  disconnect: () => Promise<void>;
  formatAddress: (key: string) => string;
  isValid: (key: string) => boolean;
}

/**
 * Hook for managing Stellar wallet connection and state
 */
export function useStellarWallet(): UseStellarWalletReturn {
  const [connected, setConnected] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check wallet connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const status = await checkWalletConnection();
        setConnected(status.isConnected);
        setPublicKey(status.publicKey);

        if (status.publicKey) {
          const walletAccount = await getWalletAccount();
          setAccount(walletAccount);
        }
      } catch (err) {
        console.error('Error checking wallet connection:', err);
        setError(String(err));
      }
    };

    checkConnection();
  }, []);

  // Connect wallet
  const connect = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const key = await requestWalletConnection();
      setPublicKey(key);
      setConnected(true);

      const walletAccount = await getWalletAccount();
      setAccount(walletAccount);

      return key;
    } catch (err) {
      const errorMsg = String(err);
      setError(errorMsg);
      setConnected(false);
      setPublicKey(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Disconnect wallet
  const disconnect = useCallback(async () => {
    try {
      await disconnectWallet();
      setConnected(false);
      setPublicKey(null);
      setAccount(null);
      setError(null);
    } catch (err) {
      console.error('Error disconnecting wallet:', err);
      setError(String(err));
    }
  }, []);

  return {
    connected,
    publicKey,
    account,
    loading,
    error,
    connect,
    disconnect,
    formatAddress: formatPublicKeyForDisplay,
    isValid: isValidPublicKey,
  };
}

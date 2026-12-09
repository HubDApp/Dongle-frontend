/**
 * React Hook for Stellar Smart Contract Interactions
 * 
 * Provides read and write operations for Soroban contracts
 */

import { useEffect, useState, useCallback } from 'react';
import { xdr } from 'stellar-sdk';
import {
  readContract,
  writeContract,
  verifyContractConfiguration,
  parseContractError,
  getActiveContracts,
} from '@/services/stellar/contract.service';
import { useStellarWallet } from './useStellarWallet';

export interface UseContractReadReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export interface UseContractWriteReturn<T> {
  write: (args: xdr.ScVal[]) => Promise<boolean>;
  writing: boolean;
  error: string | null;
  success: boolean;
  transactionId: string | null;
}

/**
 * Hook for reading contract data (no signature required)
 */
export function useContractRead<T = any>(
  contractId: string,
  methodName: string,
  args: xdr.ScVal[] = [],
  enabled: boolean = true
): UseContractReadReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!enabled || !contractId || !methodName) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await readContract<T>(contractId, methodName, args);

      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.error || 'Failed to read contract');
      }
    } catch (err) {
      setError(parseContractError(err));
    } finally {
      setLoading(false);
    }
  }, [contractId, methodName, args, enabled]);

  // Auto-refetch when parameters change
  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}

/**
 * Hook for writing to contracts (requires wallet signature)
 */
export function useContractWrite<T = any>(
  contractId: string,
  methodName: string
): UseContractWriteReturn<T> {
  const { publicKey, account, connected } = useStellarWallet();
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [transactionId, setTransactionId] = useState<string | null>(null);

  const write = useCallback(
    async (args: xdr.ScVal[]) => {
      if (!connected || !publicKey || !account) {
        setError('Wallet is not connected');
        return false;
      }

      try {
        setWriting(true);
        setError(null);
        setSuccess(false);

        const result = await writeContract<T>(
          contractId,
          methodName,
          args,
          account
        );

        if (result.success) {
          setSuccess(true);
          setTransactionId(result.transactionId || null);
          return true;
        } else {
          setError(result.error || 'Contract write failed');
          return false;
        }
      } catch (err) {
        const errorMsg = parseContractError(err);
        setError(errorMsg);
        return false;
      } finally {
        setWriting(false);
      }
    },
    [contractId, methodName, connected, publicKey, account]
  );

  return {
    write,
    writing,
    error,
    success,
    transactionId,
  };
}

/**
 * Hook for checking contract configuration
 */
export function useContractConfiguration() {
  const [valid, setValid] = useState(false);
  const [contracts, setContracts] = useState<any>(null);
  const [issues, setIssues] = useState<string[]>([]);

  useEffect(() => {
    const checkConfig = () => {
      const result = verifyContractConfiguration();
      setValid(result.valid);
      setIssues(result.issues);

      if (result.valid) {
        const active = getActiveContracts();
        setContracts(active);
      }
    };

    checkConfig();
  }, []);

  return { valid, contracts, issues };
}

/**
 * Hook for contract error handling
 */
export function useContractError(error: any) {
  return parseContractError(error);
}

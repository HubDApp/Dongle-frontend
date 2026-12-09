/**
 * React Hook for Stellar Network Management
 * 
 * Provides network status, configuration, and monitoring
 */

import { useEffect, useState, useCallback } from 'react';
import {
  getNetworkConfig,
  validateNetworkConfig,
  validateContractAddresses,
  isMainnet,
  isTestnet,
} from '@/lib/stellar/network';
import {
  getSorobanClient,
  checkRpcHealth,
  getNetworkInfo,
} from '@/lib/stellar/client';

export interface NetworkStatus {
  healthy: boolean;
  connected: boolean;
  latency: number;
  lastChecked: Date | null;
}

export interface UseStellarNetworkReturn {
  config: ReturnType<typeof getNetworkConfig> | null;
  status: NetworkStatus;
  isMainnet: boolean;
  isTestnet: boolean;
  checking: boolean;
  error: string | null;
  checkHealth: () => Promise<void>;
}

/**
 * Hook for managing Stellar network status and configuration
 */
export function useStellarNetwork(): UseStellarNetworkReturn {
  const [config, setConfig] = useState<ReturnType<typeof getNetworkConfig> | null>(
    null
  );
  const [status, setStatus] = useState<NetworkStatus>({
    healthy: false,
    connected: false,
    latency: 0,
    lastChecked: null,
  });
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize configuration
  useEffect(() => {
    try {
      const networkConfig = getNetworkConfig();
      setConfig(networkConfig);

      // Validate configuration
      const validation = validateNetworkConfig();
      if (!validation.valid) {
        setError(`Network config error: ${validation.errors.join(', ')}`);
      }

      const contractValidation = validateContractAddresses();
      if (!contractValidation.valid) {
        setError(`Contract config error: ${contractValidation.errors.join(', ')}`);
      }
    } catch (err) {
      setError(String(err));
    }
  }, []);

  // Health check
  const checkHealth = useCallback(async () => {
    try {
      setChecking(true);
      setError(null);

      const startTime = Date.now();
      const isHealthy = await checkRpcHealth();
      const latency = Date.now() - startTime;

      setStatus({
        healthy: isHealthy,
        connected: isHealthy,
        latency,
        lastChecked: new Date(),
      });
    } catch (err) {
      const errorMsg = String(err);
      setError(errorMsg);
      setStatus((prev) => ({
        ...prev,
        healthy: false,
        connected: false,
        lastChecked: new Date(),
      }));
    } finally {
      setChecking(false);
    }
  }, []);

  // Initial health check
  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  // Periodic health checks (every 30 seconds)
  useEffect(() => {
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  return {
    config,
    status,
    isMainnet: config?.isMainnet || false,
    isTestnet: config?.isTestnet || false,
    checking,
    error,
    checkHealth,
  };
}

/**
 * Hook for getting detailed network information
 */
export function useStellarNetworkInfo() {
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInfo = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const networkInfo = await getNetworkInfo();
      setInfo(networkInfo);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  return { info, loading, error, refetch: fetchInfo };
}

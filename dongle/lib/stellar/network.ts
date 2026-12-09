/**
 * Stellar Network Configuration
 * 
 * Handles testnet/mainnet configuration, network validation,
 * and passphrase management for Soroban interactions.
 */

import { Networks } from 'stellar-sdk';

/**
 * Network type definitions
 */
export type NetworkType = 'testnet' | 'mainnet';

/**
 * Network configuration interface
 */
export interface NetworkConfig {
  type: NetworkType;
  passphrase: string;
  rpcUrl: string;
  horizon: string;
  isMainnet: boolean;
  isTestnet: boolean;
  nativeAsset: 'XLM';
}

/**
 * Get the network passphrase from environment or use default
 */
function getNetworkPassphrase(): string {
  return (
    process.env.NEXT_PUBLIC_SOROBAN_NETWORK_PASSPHRASE ||
    Networks.TESTNET_NETWORK_PASSPHRASE
  );
}

/**
 * Determine network type from passphrase
 */
function detectNetworkType(passphrase: string): NetworkType {
  if (passphrase.includes('Public Global')) {
    return 'mainnet';
  }
  return 'testnet';
}

/**
 * Get the appropriate Horizon URL for the network
 */
function getHorizonUrl(networkType: NetworkType): string {
  return networkType === 'mainnet'
    ? 'https://horizon.stellar.org'
    : 'https://horizon-testnet.stellar.org';
}

/**
 * Get the full network configuration
 */
export function getNetworkConfig(): NetworkConfig {
  const passphrase = getNetworkPassphrase();
  const networkType = detectNetworkType(passphrase);
  const rpcUrl = process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || '';
  const horizon = getHorizonUrl(networkType);

  return {
    type: networkType,
    passphrase,
    rpcUrl,
    horizon,
    isMainnet: networkType === 'mainnet',
    isTestnet: networkType === 'testnet',
    nativeAsset: 'XLM',
  };
}

/**
 * Validate network configuration
 */
export function validateNetworkConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const config = getNetworkConfig();

  // Check passphrase is set
  if (!config.passphrase) {
    errors.push('Network passphrase is not configured');
  }

  // Check RPC URL is set
  if (!config.rpcUrl) {
    errors.push('Soroban RPC URL is not configured');
  }

  // Check passphrase format
  if (config.passphrase && !config.passphrase.includes('Network')) {
    errors.push('Invalid network passphrase format');
  }

  // Check RPC URL format
  if (config.rpcUrl && !config.rpcUrl.includes('soroban')) {
    errors.push('Invalid Soroban RPC URL');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get network-specific contract addresses
 */
export function getContractAddresses() {
  const config = getNetworkConfig();

  return {
    projectRegistry: process.env.NEXT_PUBLIC_PROJECT_REGISTRY_CONTRACT || '',
    reviewRegistry: process.env.NEXT_PUBLIC_REVIEW_REGISTRY_CONTRACT || '',
    verificationRegistry:
      process.env.NEXT_PUBLIC_VERIFICATION_REGISTRY_CONTRACT || '',
    networkType: config.type,
  };
}

/**
 * Validate contract address format (Soroban contract ID)
 * Contract IDs are 56 characters starting with 'C'
 */
export function isValidContractId(contractId: string): boolean {
  return (
    typeof contractId === 'string' &&
    contractId.length === 56 &&
    contractId.startsWith('C') &&
    /^C[A-Z2-7]+$/.test(contractId)
  );
}

/**
 * Validate all required contract addresses
 */
export function validateContractAddresses(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const addresses = getContractAddresses();

  if (!isValidContractId(addresses.projectRegistry)) {
    errors.push('Invalid or missing PROJECT_REGISTRY_CONTRACT address');
  }

  if (!isValidContractId(addresses.reviewRegistry)) {
    errors.push('Invalid or missing REVIEW_REGISTRY_CONTRACT address');
  }

  if (!isValidContractId(addresses.verificationRegistry)) {
    errors.push('Invalid or missing VERIFICATION_REGISTRY_CONTRACT address');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Get network-specific fee information
 */
export function getNetworkFees() {
  const config = getNetworkConfig();

  return {
    baseFee: 100, // stroops
    verificationFee: config.isMainnet ? 50 : 1, // XLM
    currency: 'XLM',
  };
}

/**
 * Check if we're running in production
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Check if running on mainnet
 */
export function isMainnet(): boolean {
  return getNetworkConfig().isMainnet;
}

/**
 * Check if running on testnet
 */
export function isTestnet(): boolean {
  return getNetworkConfig().isTestnet;
}

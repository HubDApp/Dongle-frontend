/**
 * Stellar Utility Functions
 * 
 * Helper functions for common Stellar operations
 */

import { xdr, nativeToScVal, scValToNative } from 'stellar-sdk';

/**
 * Convert native JavaScript values to Soroban contract values
 */
export function toContractValue(value: any): xdr.ScVal {
  try {
    return nativeToScVal(value, { type: 'auto' });
  } catch (error) {
    console.error('Error converting to contract value:', error);
    throw error;
  }
}

/**
 * Convert Soroban contract values back to native JavaScript
 */
export function fromContractValue(scVal: xdr.ScVal): any {
  try {
    return scValToNative(scVal);
  } catch (error) {
    console.error('Error converting from contract value:', error);
    throw error;
  }
}

/**
 * Format stroops to XLM
 */
export function stroopsToXlm(stroops: number | string): number {
  const stroopAmount = typeof stroops === 'string' ? parseInt(stroops, 10) : stroops;
  return stroopAmount / 10_000_000;
}

/**
 * Format XLM to stroops
 */
export function xlmToStroops(xlm: number): string {
  return Math.floor(xlm * 10_000_000).toString();
}

/**
 * Format large numbers with commas
 */
export function formatNumber(num: number | string): string {
  return new Intl.NumberFormat('en-US').format(Number(num));
}

/**
 * Format balance for display
 */
export function formatBalance(balance: string): string {
  const num = parseFloat(balance);
  if (isNaN(num)) return '0.00';

  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(2)}K`;
  }
  return num.toFixed(2);
}

/**
 * Check if address is valid Stellar address
 */
export function isValidStellarAddress(address: string): boolean {
  if (!address || typeof address !== 'string') return false;
  if (address.length !== 56) return false;
  if (!address.startsWith('G')) return false;
  return /^G[A-Z2-7]{54}$/.test(address);
}

/**
 * Check if contract ID is valid
 */
export function isValidContractId(contractId: string): boolean {
  if (!contractId || typeof contractId !== 'string') return false;
  if (contractId.length !== 56) return false;
  if (!contractId.startsWith('C')) return false;
  return /^C[A-Z2-7]{54}$/.test(contractId);
}

/**
 * Format timestamp to readable date
 */
export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString();
}

/**
 * Calculate time elapsed since timestamp
 */
export function getTimeElapsed(timestamp: number): string {
  const now = Date.now() / 1000;
  const elapsed = now - timestamp;

  if (elapsed < 60) {
    return 'just now';
  }
  if (elapsed < 3600) {
    return `${Math.floor(elapsed / 60)}m ago`;
  }
  if (elapsed < 86400) {
    return `${Math.floor(elapsed / 3600)}h ago`;
  }
  if (elapsed < 604800) {
    return `${Math.floor(elapsed / 86400)}d ago`;
  }

  return formatTimestamp(timestamp);
}

/**
 * Truncate address for display
 */
export function truncateAddress(
  address: string,
  startChars: number = 4,
  endChars: number = 6
): string {
  if (!address || address.length <= startChars + endChars) {
    return address;
  }
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Generate transaction ID from result
 */
export function getTransactionId(resultXdr: string): string {
  // In a real implementation, this would extract the actual TX ID
  // For now, return a hash of the result
  return resultXdr.substring(0, 16).toUpperCase();
}

/**
 * Validate rating (1-5)
 */
export function isValidRating(rating: any): boolean {
  if (typeof rating !== 'number') return false;
  return rating >= 1 && rating <= 5;
}

/**
 * Categorize projects
 */
export const PROJECT_CATEGORIES = [
  'DeFi',
  'NFT',
  'Gaming',
  'Tools',
  'DAO',
  'Wallet',
  'Education',
  'Other',
] as const;

export type ProjectCategory = typeof PROJECT_CATEGORIES[number];

export function isValidCategory(category: any): category is ProjectCategory {
  return PROJECT_CATEGORIES.includes(category);
}

/**
 * Sentiment analysis helper
 */
export const SENTIMENTS = ['positive', 'neutral', 'negative'] as const;
export type Sentiment = typeof SENTIMENTS[number];

export function determineSentiment(rating: number): Sentiment {
  if (rating >= 4) return 'positive';
  if (rating === 3) return 'neutral';
  return 'negative';
}

/**
 * Verification status colors
 */
export const VERIFICATION_COLORS = {
  pending: '#FFA500',
  approved: '#00AA00',
  rejected: '#FF0000',
  suspended: '#FF6600',
} as const;

export function getVerificationColor(
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
): string {
  return VERIFICATION_COLORS[status];
}

/**
 * Error message formatter
 */
export function formatErrorMessage(error: any): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && 'message' in error) {
    return error.message;
  }

  return 'An unknown error occurred';
}

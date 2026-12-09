/**
 * Stellar/Soroban Type Definitions
 * 
 * TypeScript interfaces and types for all Stellar-related operations
 */

/**
 * Project data structure from blockchain
 */
export interface StellarProject {
  id: string;
  owner: string; // Public key
  name: string;
  description: string;
  category: string;
  website: string;
  github: string;
  twitter: string;
  discord: string;
  logoCid: string; // IPFS CID
  createdAt: number; // Unix timestamp
  updatedAt: number; // Unix timestamp
  status: 'active' | 'inactive' | 'delisted';
  rating: number; // Average rating 1-5
  reviewCount: number;
}

/**
 * Review data from blockchain
 */
export interface StellarReview {
  id: string;
  projectId: string;
  reviewer: string; // Public key
  rating: number; // 1-5
  comment: string;
  commentCid: string; // IPFS CID for full review
  sentiment: 'positive' | 'neutral' | 'negative';
  helpfulCount: number;
  createdAt: number; // Unix timestamp
  updatedAt: number; // Unix timestamp
  status: 'active' | 'flagged' | 'removed';
}

/**
 * Verification request data
 */
export interface StellarVerificationRequest {
  id: string;
  projectId: string;
  requester: string; // Public key
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  evidenceCid: string; // IPFS CID
  auditLink: string;
  requestedAt: number; // Unix timestamp
  resolvedAt: number | null; // Unix timestamp
  resolver: string | null; // Admin public key
  resolutionNotes: string;
  feePaid: string; // Amount in stroops
}

/**
 * Verification tier levels
 */
export type VerificationTier = 'basic' | 'security' | 'audited';

/**
 * Verification badge information
 */
export interface VerificationBadge {
  verified: boolean;
  tier?: VerificationTier;
  verifiedAt?: number;
  expiresAt?: number;
  metadata?: {
    auditor?: string;
    auditUrl?: string;
  };
}

/**
 * Account information from blockchain
 */
export interface StellarAccount {
  publicKey: string;
  balance: string; // XLM amount
  nativeBalance: string; // XLM amount
  sequence: string; // Current sequence number
  subentryCount: number;
  inflationDestination?: string;
  flags: {
    authRequired: boolean;
    authRevocable: boolean;
    authImmutable: boolean;
  };
}

/**
 * Transaction information
 */
export interface StellarTransaction {
  id: string;
  hash: string;
  ledger: number;
  createdAt: string; // ISO 8601 timestamp
  operationCount: number;
  source: string; // Public key
  fee: string; // stroops
  memoType: string;
  memo: string;
  status: 'success' | 'failed' | 'pending';
}

/**
 * Operation result
 */
export interface OperationResult {
  id: string;
  transactionHash: string;
  type: string;
  source: string; // Public key
  createdAt: string; // ISO 8601
  status: 'success' | 'failed';
  details?: Record<string, any>;
}

/**
 * Contract invocation request
 */
export interface ContractInvocationRequest {
  contractId: string;
  methodName: string;
  args: any[];
  requiredSignature: boolean;
  estimatedFee?: string;
}

/**
 * Contract invocation response
 */
export interface ContractInvocationResponse {
  success: boolean;
  transactionId?: string;
  result?: any;
  error?: string;
  receipt?: {
    ledger: number;
    closedAt: string;
    fee: string;
  };
}

/**
 * Fee information
 */
export interface FeeInfo {
  baseFee: number; // stroops per operation
  verificationFee: number; // XLM
  estimatedTotal: number; // XLM
}

/**
 * Network statistics
 */
export interface NetworkStats {
  ledgerSeq: number;
  ledgerCloseTime: string;
  protocolVersion: number;
  baseFee: number;
  baseReserve: number;
  txCount: number;
  operationCount: number;
}

/**
 * Wallet connection context
 */
export interface WalletContext {
  connected: boolean;
  publicKey: string | null;
  account?: StellarAccount;
  network: 'testnet' | 'mainnet';
  connecting: boolean;
  error?: string;
}

/**
 * Transaction signing context
 */
export interface SigningContext {
  transactionXdr: string;
  networkPassphrase: string;
  source: string; // Public key
  signed: boolean;
  signedXdr?: string;
  error?: string;
}

/**
 * Soroban event log
 */
export interface SorobanEvent {
  type: string;
  id: {
    ledger: number;
    tx: number;
    event: number;
  };
  ledger: number;
  txnHash: string;
  created: string; // ISO 8601
  source: string; // Contract ID
  data: {
    topics: string[];
    raw: string;
  };
}

/**
 * Smart contract event
 */
export interface ContractEvent {
  eventType:
    | 'ProjectRegistered'
    | 'ProjectUpdated'
    | 'ReviewSubmitted'
    | 'ReviewUpdated'
    | 'VerificationRequested'
    | 'VerificationApproved'
    | 'VerificationRejected'
    | 'FeePaid';
  projectId?: string;
  reviewer?: string;
  timestamp: number;
  data: Record<string, any>;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  limit: number;
  offset: number;
  cursor?: string;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
  cursor?: string;
  hasMore: boolean;
}

/**
 * Contract method metadata
 */
export interface ContractMethod {
  name: string;
  description: string;
  readOnly: boolean;
  parameters: Array<{
    name: string;
    type: string;
    description: string;
  }>;
  returnType: string;
  authorization: 'public' | 'owner' | 'admin';
}

/**
 * Error types for contract operations
 */
export enum ContractErrorType {
  UNAUTHORIZED = 'UNAUTHORIZED',
  NOT_FOUND = 'NOT_FOUND',
  INVALID_INPUT = 'INVALID_INPUT',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  INSUFFICIENT_FUNDS = 'INSUFFICIENT_FUNDS',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Contract error with details
 */
export interface ContractError extends Error {
  type: ContractErrorType;
  contractId?: string;
  method?: string;
  details?: Record<string, any>;
}

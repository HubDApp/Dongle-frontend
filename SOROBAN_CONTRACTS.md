# Soroban Smart Contracts Reference

## Overview

Dongle relies on four Soroban smart contracts deployed on the Stellar network. This document describes each contract, its interface, and how the frontend interacts with it.

## Contract Architecture

All contracts follow these principles:
- **Immutability:** Once deployed, contract code cannot be changed
- **On-Chain Verification:** All data is verifiable on the blockchain
- **Transparent Fees:** Verification costs are paid directly on-chain
- **Access Control:** Functions enforce authorization rules

## 1. Project Registry Contract

### Purpose
Maintains a registry of all projects submitted to Dongle. Stores metadata and allows project owners to update information.

### Data Structure
```
Project {
  id: String              // Unique project identifier
  owner: Address          // Project owner's wallet address
  name: String            // Project name
  description: String     // Short description (max 500 chars)
  category: String        // Category (DeFi, NFT, Gaming, Tools, DAO, etc.)
  website: String         // Project website URL
  github: String          // GitHub repository URL
  twitter: String         // Twitter handle
  discord: String         // Discord server link
  logo_cid: String        // IPFS CID for project logo
  created_at: Timestamp   // Creation timestamp
  updated_at: Timestamp   // Last update timestamp
  status: String          // active | inactive | delisted
}
```

### Key Functions

#### `register_project(project_data) -> String`
Registers a new project.
- **Parameters:** Project metadata
- **Returns:** Project ID
- **Authorization:** Any wallet
- **Fee:** None (covered by network fees)
- **Errors:** Duplicate project name, invalid URL format

#### `update_project(project_id, updates) -> bool`
Updates existing project metadata.
- **Parameters:** Project ID and fields to update
- **Returns:** Success boolean
- **Authorization:** Project owner only
- **Errors:** Unauthorized, project not found

#### `get_project(project_id) -> Project`
Retrieves project details.
- **Parameters:** Project ID
- **Returns:** Full project data
- **Authorization:** Public read (no signature needed)

#### `get_all_projects() -> Vec<Project>`
Retrieves all active projects.
- **Returns:** List of all projects
- **Authorization:** Public read

#### `search_projects(category) -> Vec<Project>`
Searches projects by category.
- **Parameters:** Category filter
- **Returns:** Filtered project list
- **Authorization:** Public read

### Frontend Integration
```typescript
// Get project details
const project = await sorobanClient.invokeReadOnly(
  projectRegistryContract,
  "get_project",
  [projectId]
);

// Register new project
const tx = projectRegistryContract.methods
  .register_project({
    name: "My DeFi App",
    category: "DeFi",
    website: "https://myapp.com",
    // ... other fields
  })
  .build();

const signed = await freighter.signTransaction(tx);
await sorobanClient.submitTransaction(signed);
```

## 2. Review Registry Contract

### Purpose
Stores all user reviews and ratings for projects. Implements 5-star rating system with optional written reviews.

### Data Structure
```
Review {
  id: String              // Unique review identifier
  project_id: String      // Referenced project
  reviewer: Address       // Reviewer's wallet address
  rating: u32            // 1-5 stars
  comment: String         // Optional written review (max 1000 chars)
  comment_cid: String    // IPFS CID for full review content
  sentiment: String      // positive | neutral | negative (auto-classified)
  helpful_count: u32     // Number of helpful votes
  created_at: Timestamp  // Creation timestamp
  updated_at: Timestamp  // Last update timestamp
  status: String         // active | flagged | removed
}
```

### Key Functions

#### `submit_review(project_id, rating, comment) -> String`
Submits a new review for a project.
- **Parameters:** Project ID, rating (1-5), optional comment
- **Returns:** Review ID
- **Authorization:** Any connected wallet
- **Fee:** None
- **Rules:** One review per wallet per project
- **Errors:** Invalid rating, duplicate review, project not found

#### `update_review(review_id, rating, comment) -> bool`
Updates an existing review.
- **Parameters:** Review ID, new rating and comment
- **Returns:** Success boolean
- **Authorization:** Review author only
- **Errors:** Unauthorized, review not found

#### `get_project_reviews(project_id) -> Vec<Review>`
Retrieves all reviews for a project.
- **Parameters:** Project ID
- **Returns:** List of reviews
- **Authorization:** Public read

#### `get_average_rating(project_id) -> f64`
Calculates average rating for a project.
- **Parameters:** Project ID
- **Returns:** Average rating (1.0-5.0)
- **Authorization:** Public read

#### `get_user_review(project_id, wallet_address) -> Review`
Gets the authenticated user's review for a project.
- **Parameters:** Project ID
- **Returns:** User's review or null
- **Authorization:** Public read

### Sentiment Analysis
The contract automatically classifies review sentiment:
- **Positive:** 4-5 stars, keywords: "great", "love", "excellent"
- **Neutral:** 3 stars or generic comments
- **Negative:** 1-2 stars, keywords: "poor", "bug", "broken"

Frontend can override auto-classification via admin panel.

### Frontend Integration
```typescript
// Submit review
const tx = reviewRegistryContract.methods
  .submit_review(
    projectId,
    5,  // rating
    "Amazing project! Highly recommend."
  )
  .build();

const signed = await freighter.signTransaction(tx);
await sorobanClient.submitTransaction(signed);

// Get project reviews
const reviews = await sorobanClient.invokeReadOnly(
  reviewRegistryContract,
  "get_project_reviews",
  [projectId]
);

// Get average rating
const avgRating = await sorobanClient.invokeReadOnly(
  reviewRegistryContract,
  "get_average_rating",
  [projectId]
);
```

## 3. Verification Registry Contract

### Purpose
Tracks project verification status and manages the verification workflow. Only verified projects get the verification badge.

### Data Structure
```
VerificationRequest {
  id: String              // Unique request identifier
  project_id: String      // Project being verified
  requester: Address      // Wallet that requested verification
  status: String          // pending | approved | rejected | suspended
  evidence_cid: String    // IPFS CID containing verification evidence
  audit_link: String      // External link to audit or documentation
  requested_at: Timestamp // Request creation time
  resolved_at: Timestamp  // Resolution time (null if pending)
  resolver: Address       // Admin who resolved (null if pending)
  resolution_notes: String // Admin notes on decision
  fee_paid: Amount        // Verification fee in native currency
}
```

### Key Functions

#### `request_verification(project_id, evidence_cid, audit_link) -> String`
Submits a verification request.
- **Parameters:** Project ID, IPFS CID with evidence, audit URL
- **Returns:** Request ID
- **Authorization:** Project owner only
- **Fee:** Paid via Fee Manager Contract
- **Errors:** Already verified, pending request exists

#### `approve_verification(request_id, notes) -> bool`
Approves a verification request (admin only).
- **Parameters:** Request ID, resolution notes
- **Returns:** Success boolean
- **Authorization:** Admin-only (from `NEXT_PUBLIC_ADMIN_ALLOWLIST`)
- **Effect:** Project receives verification badge

#### `reject_verification(request_id, notes) -> bool`
Rejects a verification request with explanation (admin only).
- **Parameters:** Request ID, rejection reason
- **Returns:** Success boolean
- **Authorization:** Admin-only
- **Effect:** Requester can reapply

#### `suspend_verification(project_id, reason) -> bool`
Suspends verification (removes badge temporarily).
- **Parameters:** Project ID, suspension reason
- **Returns:** Success boolean
- **Authorization:** Admin-only
- **Use Case:** Security concerns, policy violations

#### `get_verification_status(project_id) -> VerificationRequest`
Gets current verification status for a project.
- **Parameters:** Project ID
- **Returns:** Verification request details
- **Authorization:** Public read

#### `get_pending_requests() -> Vec<VerificationRequest>`
Lists all pending verification requests (admin view).
- **Returns:** Paginated list of pending requests
- **Authorization:** Admin-only

### Verification Tiers (Future Enhancement)
```
Tier 1: Basic Verification
  - Project metadata verified
  - Team identity confirmed
  - License audit completed

Tier 2: Security Verified
  - Security audit completed
  - Smart contract audited (if applicable)
  - Community review score > 4.0

Tier 3: Fully Audited
  - Full third-party audit
  - Ongoing monitoring
  - Reserved for high-value projects
```

### Frontend Integration
```typescript
// Request verification
const tx = verificationRegistryContract.methods
  .request_verification(
    projectId,
    "QmXxxx...", // IPFS CID with audit docs
    "https://audit.example.com/report"
  )
  .build();

const signed = await freighter.signTransaction(tx);
await sorobanClient.submitTransaction(signed);

// Admin: Approve verification
const approveTx = verificationRegistryContract.methods
  .approve_verification(
    requestId,
    "Audit completed successfully"
  )
  .build();

// Get status
const status = await sorobanClient.invokeReadOnly(
  verificationRegistryContract,
  "get_verification_status",
  [projectId]
);
```

## 4. Fee Manager Contract

### Purpose
Handles verification request fees. Ensures transparent, on-chain fee collection for verification submissions.

### Data Structure
```
FeeConfig {
  verification_fee: Amount    // Amount in XLM or USDC
  collection_address: Address // Where fees are collected
  treasury_fund: Amount       // Total collected fees
  fee_history: Vec<Transaction> // All fee transactions
}
```

### Key Functions

#### `get_verification_fee() -> Amount`
Gets the current verification fee.
- **Returns:** Fee amount in native currency (XLM)
- **Authorization:** Public read

#### `pay_verification_fee(project_id, asset_code) -> bool`
Pays the verification fee for a project.
- **Parameters:** Project ID, payment asset (XLM or USDC)
- **Returns:** Success boolean
- **Authorization:** Any wallet with sufficient balance
- **Effect:** Fee transferred to treasury

#### `get_fee_history(project_id) -> Vec<FeeTransaction>`
Retrieves fee payment history for auditing.
- **Parameters:** Project ID
- **Returns:** List of fee transactions
- **Authorization:** Admin-only

#### `set_verification_fee(new_fee) -> bool`
Updates the verification fee (admin only).
- **Parameters:** New fee amount
- **Returns:** Success boolean
- **Authorization:** Admin-only
- **Event:** Logs fee change on-chain

#### `withdraw_treasury(amount, recipient) -> bool`
Withdraws collected fees to treasury address (admin only).
- **Parameters:** Amount, recipient address
- **Returns:** Success boolean
- **Authorization:** Admin-only
- **Tracking:** All withdrawals logged on-chain

### Fee Structure
- **Standard Verification:** 50 XLM
- **Security Audit Tier:** 100 XLM
- **Governance:** 1% of collected fees donated to Stellar Development Foundation
- **Fees are non-refundable** (but can appeal rejection for reapplication)

### Frontend Integration
```typescript
// Get current fee
const fee = await sorobanClient.invokeReadOnly(
  feeManagerContract,
  "get_verification_fee",
  []
);

console.log(`Verification fee: ${fee} XLM`);

// Pay verification fee
const tx = feeManagerContract.methods
  .pay_verification_fee(
    projectId,
    "XLM"  // or "USDC"
  )
  .build();

const signed = await freighter.signTransaction(tx);
await sorobanClient.submitTransaction(signed);
```

## Cross-Contract Interactions

### Verification Request Flow
```
1. User calls Project Registry -> register_project()
   └─ Project now discoverable

2. User calls Verification Registry -> request_verification()
   └─ Fee Manager charges fee

3. Admin calls Verification Registry -> approve_verification()
   └─ Project receives verification badge

4. Users see verified badge in UI
   └─ Fetched from Verification Registry Contract
```

### Review Submission Flow
```
1. User calls Review Registry -> submit_review()
   └─ Review stored on-chain

2. Frontend fetches reviews via -> get_project_reviews()
   └─ Display all reviews in UI

3. Admin can moderate via -> flag_review() (if implemented)
   └─ Community trust maintained
```

## Error Handling

All contract functions return standardized errors:

```
ContractError::Unauthorized       // User lacks permission
ContractError::NotFound          // Resource doesn't exist
ContractError::InvalidInput      // Invalid parameter format
ContractError::AlreadyExists     // Duplicate entry
ContractError::InsufficientFunds // User balance too low
ContractError::NetworkError      // RPC connectivity issue
```

## Gas Optimization

- **Read operations:** Free (no gas cost)
- **Write operations:** ~300-1000 stroops per transaction
- **Batch operations:** Use Soroban's multi-operation batching when available
- **Caching:** Frontend caches contract reads for 5-10 minutes

## Monitoring & Analytics

Track these metrics:
- Total projects registered
- Average project rating
- Verification approval rate
- Total fees collected
- Active users (unique wallets)
- Review sentiment distribution

Access via `/api/analytics` endpoint (cron-updated daily at 00:00 UTC).

## Deployment Checklist

Before deploying to mainnet:
- [ ] All contracts audited by third party
- [ ] Testnet deployment successful with 2+ week testing period
- [ ] Fee structure approved by governance
- [ ] Admin allowlist finalized
- [ ] Contract upgrade mechanism tested
- [ ] Disaster recovery plan documented
- [ ] Legal review completed

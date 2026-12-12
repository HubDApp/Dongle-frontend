/**
 * DataAccessRegistry
 *
 * Central registry that wires concrete repository implementations to the
 * interfaces consumed by services and UI components.
 *
 * Default bindings use mock (in-memory / localStorage) implementations so
 * the app works out-of-the-box during local development and testing.
 *
 * When real (non-placeholder) Soroban contract IDs are configured, the
 * SorobanProjectRepository is registered automatically so the app reads
 * live on-chain data without any extra wiring.
 *
 * To override in tests or for custom backends:
 *
 *   import { registry } from "@/services/data-access/registry";
 *   import { ApiProjectRepository } from "@/services/data-access/ApiProjectRepository";
 *
 *   registry.setProjectRepository(new ApiProjectRepository());
 */

import { IProjectRepository } from "./IProjectRepository.service";
import { IReviewRepository } from "./IReviewRepository.service";
import { IUpdateRepository } from "./IUpdateRepository.service";
import { MockProjectRepository } from "./MockProjectRepository.service";
import { MockReviewRepository } from "./MockReviewRepository.service";
import { MockUpdateRepository } from "./MockUpdateRepository.service";
import { SorobanProjectRepository } from "./SorobanProjectRepository.service";
import {
  DONGLE_CONTRACTS,
  DEV_CONTRACT_PLACEHOLDER,
} from "@/constants/contracts";

/** True when the app is configured with real (deployed) contract IDs. */
function hasRealContracts(): boolean {
  return DONGLE_CONTRACTS.PROJECT_REGISTRY !== DEV_CONTRACT_PLACEHOLDER;
}

class DataAccessRegistry {
  private _projects: IProjectRepository = hasRealContracts()
    ? new SorobanProjectRepository()
    : new MockProjectRepository();

  private _reviews: IReviewRepository = new MockReviewRepository();
  private _updates: IUpdateRepository = new MockUpdateRepository();

  // ── Getters ───────────────────────────────────────────────────────────────

  get projects(): IProjectRepository {
    return this._projects;
  }

  get reviews(): IReviewRepository {
    return this._reviews;
  }

  get updates(): IUpdateRepository {
    return this._updates;
  }

  // ── Setters (for production / test overrides) ─────────────────────────────

  setProjectRepository(repo: IProjectRepository): void {
    this._projects = repo;
  }

  setReviewRepository(repo: IReviewRepository): void {
    this._reviews = repo;
  }

  setUpdateRepository(repo: IUpdateRepository): void {
    this._updates = repo;
  }
}

/** Singleton registry — import this anywhere you need data access. */
export const registry = new DataAccessRegistry();

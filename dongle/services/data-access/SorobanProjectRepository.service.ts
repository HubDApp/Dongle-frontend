/**
 * SorobanProjectRepository
 *
 * IProjectRepository implementation backed by the Soroban Project Registry
 * smart contract via RPC simulation.
 *
 * This is the production repository. It is registered in the DataAccessRegistry
 * when real (non-placeholder) contract IDs are present.  The MockProjectRepository
 * remains active during local development and tests.
 *
 * Contract reads use `simulateTransaction` (read-only, no fee, no signing) so
 * they work without a connected wallet.
 */

import {
  rpc,
  Contract,
  TransactionBuilder,
  Account,
  BASE_FEE,
  nativeToScVal,
  scValToNative,
} from "stellar-sdk";
import { IProjectRepository } from "./IProjectRepository.service";
import { Project } from "@/types/project";
import { SOROBAN_CONFIG, DONGLE_CONTRACTS } from "@/constants/contracts";
import { CATEGORY_FORM_MAP } from "@/types/project";

const server = new rpc.Server(SOROBAN_CONFIG.RPC_URL, { timeout: 15000 });

/**
 * Synthetic "read-only" account used to simulate contract calls.
 * Any valid G-address works for simulation; the account does not need funds.
 */
const SIMULATION_ACCOUNT =
  "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN";

/** Simulate a read-only contract call and return the decoded native JS value. */
async function simulateContractCall<T>(
  contractId: string,
  method: string,
  args: ReturnType<typeof nativeToScVal>[],
): Promise<T | null> {
  try {
    const contract = new Contract(contractId);
    const account = await server.getAccount(SIMULATION_ACCOUNT).catch(() => {
      // If the simulation account isn't funded on this network return a minimal stub
      return { accountId: () => SIMULATION_ACCOUNT, sequenceNumber: () => "0" };
    });

    const source = new Account(
      account.accountId?.() ?? SIMULATION_ACCOUNT,
      account.sequenceNumber?.() ?? "0",
    );

    const tx = new TransactionBuilder(source, {
      fee: BASE_FEE,
      networkPassphrase: SOROBAN_CONFIG.NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const sim = await server.simulateTransaction(tx);

    if (rpc.Api.isSimulationError(sim)) {
      console.warn(`[SorobanProjectRepository] Simulation error (${method}):`, sim.error);
      return null;
    }

    if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
      return null;
    }

    return scValToNative(sim.result.retval) as T;
  } catch (err) {
    console.warn(`[SorobanProjectRepository] simulateContractCall(${method}) failed:`, err);
    return null;
  }
}

/** Map a raw contract return value (plain JS object) to a canonical Project. */
function mapContractProject(raw: Record<string, unknown>): Project | null {
  if (!raw || typeof raw !== "object") return null;

  const id = String(raw.id ?? "");
  const name = String(raw.name ?? "");
  if (!id || !name) return null;

  const rawCategory = String(raw.category ?? "");
  const primaryCategory =
    CATEGORY_FORM_MAP[rawCategory.toLowerCase()] ??
    // If the contract already stores display labels, use them directly
    (Object.values(CATEGORY_FORM_MAP).includes(rawCategory as never)
      ? (rawCategory as Project["primaryCategory"])
      : "Infrastructure");

  return {
    id,
    name,
    primaryCategory,
    description: String(raw.description ?? ""),
    rating: Number(raw.rating ?? 0),
    reviews: Number(raw.review_count ?? 0),
    createdAt: String(raw.created_at ?? new Date().toISOString()),
    websiteUrl: String(raw.website_url ?? raw.websiteUrl ?? ""),
    githubUrl: raw.github_url ? String(raw.github_url) : undefined,
    logoUrl: raw.logo_url ? String(raw.logo_url) : undefined,
    docsUrl: raw.docs_url ? String(raw.docs_url) : undefined,
    auditReportUrl: raw.audit_report_url ? String(raw.audit_report_url) : undefined,
    bugBountyUrl: raw.bug_bounty_url ? String(raw.bug_bounty_url) : undefined,
    ownerAddress: raw.owner ? String(raw.owner) : undefined,
    roadmapCid: raw.roadmap_cid ? String(raw.roadmap_cid) : undefined,
    contractAddresses: Array.isArray(raw.contract_addresses)
      ? (raw.contract_addresses as string[]).filter(Boolean)
      : undefined,
    tags: Array.isArray(raw.tags) ? (raw.tags as string[]) : undefined,
  };
}

export class SorobanProjectRepository implements IProjectRepository {
  async getAll(): Promise<Project[]> {
    const raw = await simulateContractCall<Record<string, unknown>[]>(
      DONGLE_CONTRACTS.PROJECT_REGISTRY,
      "get_all_projects",
      [],
    );

    if (!Array.isArray(raw)) {
      console.warn("[SorobanProjectRepository] getAll: unexpected response, returning empty list");
      return [];
    }

    return raw.map(mapContractProject).filter((p): p is Project => p !== null);
  }

  async getById(id: string): Promise<Project | null> {
    const raw = await simulateContractCall<Record<string, unknown>>(
      DONGLE_CONTRACTS.PROJECT_REGISTRY,
      "get_project",
      [nativeToScVal(id)],
    );

    if (!raw) return null;
    return mapContractProject(raw);
  }

  async getByCategory(category: string): Promise<Project[]> {
    if (category === "All") return this.getAll();

    const raw = await simulateContractCall<Record<string, unknown>[]>(
      DONGLE_CONTRACTS.PROJECT_REGISTRY,
      "get_projects_by_category",
      [nativeToScVal(category)],
    );

    if (!Array.isArray(raw)) {
      // Fallback: filter client-side from the full list
      const all = await this.getAll();
      return all.filter((p) => p.primaryCategory === category);
    }

    return raw.map(mapContractProject).filter((p): p is Project => p !== null);
  }

  async getByTags(tags: string[]): Promise<Project[]> {
    if (!tags.length) return this.getAll();
    // Tags are not a first-class contract query; filter client-side
    const all = await this.getAll();
    return all.filter((p) => p.tags?.some((t) => tags.includes(t)));
  }

  async search(query: string): Promise<Project[]> {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAll();

    // Attempt a contract-side search if the registry exposes it
    const raw = await simulateContractCall<Record<string, unknown>[]>(
      DONGLE_CONTRACTS.PROJECT_REGISTRY,
      "search_projects",
      [nativeToScVal(query)],
    );

    if (Array.isArray(raw)) {
      return raw.map(mapContractProject).filter((p): p is Project => p !== null);
    }

    // Fallback: simple client-side filter
    const all = await this.getAll();
    return all.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags?.some((t) => t.toLowerCase().includes(q)),
    );
  }
}

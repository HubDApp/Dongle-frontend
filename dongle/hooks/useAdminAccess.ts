"use client";

/**
 * useAdminAccess
 *
 * Determines whether the currently connected wallet is authorized to access
 * the admin dashboard.
 *
 * ─── Source of admin truth ───────────────────────────────────────────────────
 * Authorization is enforced server-side via the `ADMIN_ALLOWLIST` environment
 * variable (no NEXT_PUBLIC_ prefix — never inlined into the client bundle).
 * This hook calls `GET /api/admin/me?address=G...` which returns a boolean
 * without exposing the full list.
 *
 * The old NEXT_PUBLIC_ADMIN_ALLOWLIST approach inlined all admin keys into
 * every visitor's JS bundle, which is a minor information disclosure.  This
 * approach reveals nothing — only the queried wallet learns whether it has
 * access.
 *
 * API route: /api/admin/me
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect } from "react";
import { useWalletPageGate, type WalletPageGateResult } from "@/hooks/useWalletPageGate";

export interface AdminAccessResult {
  /** True only when the wallet is connected, on the correct network, and in the allowlist. */
  isAdmin: boolean;
  /**
   * True while the admin check hasn't settled yet (wallet gate loading or
   * the server check in-flight).  Show a loading indicator instead of an
   * access-denied screen during this window.
   */
  isAdminChecking: boolean;
  /** Forward the full gate result so pages can render per-state wallet panels. */
  gate: WalletPageGateResult;
}

export function useAdminAccess(): AdminAccessResult {
  const gate = useWalletPageGate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    if (gate.state !== "ready" || !gate.publicKey) {
      setIsAdmin(false);
      setIsChecking(gate.state === "account-loading");
      return;
    }

    const address = gate.publicKey;
    setIsChecking(true);

    const controller = new AbortController();

    fetch(`/api/admin/me?address=${encodeURIComponent(address)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { isAdmin: boolean }) => {
        setIsAdmin(Boolean(data?.isAdmin));
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          console.error("[useAdminAccess] Failed to verify admin access:", err);
        }
        setIsAdmin(false);
      })
      .finally(() => {
        setIsChecking(false);
      });

    return () => {
      controller.abort();
    };
  }, [gate.state, gate.publicKey]);

  const isAdminChecking = gate.state === "account-loading" || isChecking;

  return { isAdmin, isAdminChecking, gate };
}

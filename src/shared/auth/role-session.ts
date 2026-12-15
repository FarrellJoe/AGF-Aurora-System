"use client";

import { useCallback, useEffect, useState } from "react";
import { getActiveAssignment } from "@/modules/auth-access/domain/portal-rbac";
import type {
  Peran,
  StaffAssignment,
  StaffSession,
  ZonaKode,
} from "@/modules/auth-access/domain/types";

export interface ActiveStaffProfile {
  id: number;
  login: string;
  nama: string;
  jabatanLabel: string;
  peran: Peran[];
  activePeran: Peran;
  zonaKode: ZonaKode | null;
  zonaLabel: string | null;
  mode: "demo" | "live";
  assignments: StaffAssignment[];
  activeAssignmentId: string;
}

const LAST_ASSIGNMENT_STORAGE_KEY = "agf_last_assignment_by_account_v1";

export function toActiveStaffProfile(session: StaffSession): ActiveStaffProfile {
  const active = getActiveAssignment(session);
  const activePeran = active?.peran ?? session.assignments[0]?.peran ?? "warehouse";
  return {
    id: session.accountId,
    login: session.login,
    nama: session.nama,
    jabatanLabel: active?.labelPeran ?? activePeran,
    peran: [activePeran],
    activePeran,
    zonaKode: active?.zonaKode ?? null,
    zonaLabel: active?.zonaLabel ?? null,
    mode: session.mode,
    assignments: session.assignments,
    activeAssignmentId: session.activeAssignmentId,
  };
}

export function getSavedAssignmentIdForAccount(login: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_ASSIGNMENT_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[login.trim().toLowerCase()] ?? null;
  } catch {
    return null;
  }
}

export function saveAssignmentIdForAccount(login: string, assignmentId: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LAST_ASSIGNMENT_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[login.trim().toLowerCase()] = assignmentId;
    window.localStorage.setItem(LAST_ASSIGNMENT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // abaikan storage penuh
  }
}

export function notifyStaffSessionChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("agf-session-changed"));
}

export interface UseStaffSessionResult {
  session: StaffSession | null;
  profile: ActiveStaffProfile | null;
  demoModeEnabled: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  switchAssignment: (assignmentId: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

/**
 * Hook otoritatif klien yang membaca sesi staf dari server (`GET /api/v1/auth/session`).
 * Tidak pernah membuat sesi palsu atau fallback ke peran Owner dari localStorage.
 */
export function useStaffSession(): UseStaffSessionResult {
  const [session, setSession] = useState<StaffSession | null>(null);
  const [demoModeEnabled, setDemoModeEnabled] = useState<boolean>(
    (process.env.NEXT_PUBLIC_DEMO_MODE ?? "true").toLowerCase() !== "false",
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/session", { cache: "no-store" });
      const json = (await res.json().catch(() => null)) as {
        authenticated?: boolean;
        session?: StaffSession | null;
        demoModeEnabled?: boolean;
      } | null;
      if (typeof json?.demoModeEnabled === "boolean") {
        setDemoModeEnabled(json.demoModeEnabled);
      }
      if (res.ok && json?.authenticated && json.session) {
        setSession(json.session);
      } else {
        setSession(null);
      }
    } catch {
      setError("Gagal memeriksa sesi aktif ke server.");
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const handler = () => {
      void refresh();
    };
    window.addEventListener("agf-session-changed", handler);
    return () => window.removeEventListener("agf-session-changed", handler);
  }, [refresh]);

  const switchAssignment = useCallback(
    async (assignmentId: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/v1/auth/switch-assignment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ assignmentId }),
        });
        const json = (await res.json().catch(() => null)) as {
          session?: StaffSession;
          error?: { message?: string };
        } | null;
        if (!res.ok || !json?.session) {
          return {
            ok: false,
            error: json?.error?.message ?? "Gagal mengganti penugasan aktif.",
          };
        }
        saveAssignmentIdForAccount(json.session.login, json.session.activeAssignmentId);
        setSession(json.session);
        notifyStaffSessionChanged();
        return { ok: true };
      } catch {
        return { ok: false, error: "Gagal terhubung ke server untuk mengganti peran." };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // tetap bersihkan state lokal
    }
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("agf_access_token");
    }
    setSession(null);
    notifyStaffSessionChanged();
  }, []);

  return {
    session,
    profile: session ? toActiveStaffProfile(session) : null,
    demoModeEnabled,
    loading,
    error,
    refresh,
    switchAssignment,
    logout,
  };
}

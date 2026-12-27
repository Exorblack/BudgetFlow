"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DirectorDashboard } from "@/components/Home1/director-dashboard";
import { EmployeeDashboard } from "@/components/Home1/employee-dashboard";
import { isValidJwt, normalizeRole } from "@/lib/auth";
import { getCookie } from "@/lib/cookies";

type Session = { name: string; role: string; id: number | null };

function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function claim(
  payload: Record<string, unknown> | null,
  keys: string[],
): string {
  if (!payload) return "";
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function readSession(): Session | null {
  const token = getCookie("token") ?? "";
  if (!isValidJwt(token)) return null;

  const payload = decodePayload(token);
  const name =
    claim(payload, ["name", "userName", "username", "Name", "UserName"]) ||
    getCookie("name") ||
    "";
  const rawRole =
    claim(payload, ["role", "Role", "roleName", "RoleName"]) ||
    getCookie("role") ||
    "";
  const role = normalizeRole(rawRole) || (rawRole ? "Employee" : "");

  const rawId =
    payload?.nameidentifier ??
    payload?.nameIdentifier ??
    payload?.NameIdentifier ??
    payload?.[
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"
    ] ??
    payload?.userId ??
    payload?.UserId ??
    payload?.id ??
    payload?.Id ??
    payload?.sub ??
    payload?.nameid ??
    payload?.nameId;
  const id = rawId != null && rawId !== "" ? Number(rawId) || null : null;

  return name ? { name, role, id } : null;
}

export default function Dashboard() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const found = readSession();
    if (!found) {
      router.replace("/login");
      return;
    }
    setSession(found);
    setReady(true);
  }, [router]);

  if (!ready || !session) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-sm text-zinc-400">Loading...</p>
      </main>
    );
  }

  const isManager = session.role === "Manager";

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-sm font-medium text-emerald-400">
          {isManager ? "Director" : "Employee"}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Dashboard
        </h1>
      </header>

      {isManager ? (
        <DirectorDashboard
          currentUserId={session.id}
          currentUserName={session.name}
        />
      ) : (
        <EmployeeDashboard />
      )}
    </main>
  );
}

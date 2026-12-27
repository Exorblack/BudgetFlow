"use client";

import { LayoutDashboard, LogInIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isValidJwt, normalizeRole } from "@/lib/auth";
import { getCookie } from "@/lib/cookies";
import { NavAccount } from "./nav-account";
import { Notifications } from "./notifications";

type Session = { name: string; role: string };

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
    if (Array.isArray(value)) {
      const first = value.find(
        (item): item is string =>
          typeof item === "string" && item.trim() !== "",
      );
      if (first) return first.trim();
    }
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

  return name ? { name, role } : null;
}

export default function Nav() {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    setSession(readSession());
  }, []);

  const name = session?.name ?? "";
  const role = session?.role ?? "";

  return (
    <div className="px-6 pt-4">
      <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-5 py-3">
        <Link
          href={name ? "/Dashboard" : "/"}
          className="flex items-center gap-2 text-lg font-semibold text-white"
        >
          <span>BudgetFlow</span>
        </Link>

        {name ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link
              href="/Dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-zinc-100 transition hover:border-emerald-500"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
            <Notifications userName={name} role={role} />
            <NavAccount name={name} role={role} />
          </div>
        ) : (
          <Link
            href="/login"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-sm text-zinc-200 transition"
          >
            <span className="inline-flex items-center gap-2">
              Log in
              <LogInIcon className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}

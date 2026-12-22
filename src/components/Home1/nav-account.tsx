"use client";

import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { removeCookie } from "@/lib/cookies";

export function NavAccount({ name, role }: { name: string; role: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const value = role.trim().toLowerCase();
  const roleLabel =
    value === "manager" || value === "directior" || value === "director"
      ? "Manager"
      : "Employee";

  function logout() {
    removeCookie("token");
    removeCookie("name");
    removeCookie("role");
    setOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 transition hover:border-emerald-500"
      >
        <User className="h-4 w-4 text-emerald-400" aria-hidden="true" />
        <span className="max-w-32 truncate">{name}</span>
        <span className="text-xs text-zinc-400">{roleLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-zinc-800 bg-zinc-950 p-2 shadow-2xl"
        >
          <div className="flex items-center gap-3 rounded-lg px-3 py-2">
            <User className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-100">
                {name}
              </p>
              <p className="text-xs text-zinc-400">{roleLabel}</p>
            </div>
          </div>

          <div className="mt-2 border-t border-zinc-800 pt-2">
            <Link
              href="/Dashboard"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900 hover:text-emerald-400"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-400 transition hover:bg-zinc-900 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { PiggyBank, TrendingDown, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { BudgetPerson } from "@/lib/types";
import { cardCls, errorCls } from "@/lib/ui";
import { Expenses } from "./expenses";

export function EmployeeDashboard() {
  const [person, setPerson] = useState<BudgetPerson | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await apiFetch<BudgetPerson | BudgetPerson[]>(
        "/BudgetPerson",
      );
      setPerson(Array.isArray(data) ? (data[0] ?? null) : (data ?? null));
    } catch (err) {
      const message = errorMessage(err, "Could not load budget");
      if (!/not found/i.test(message)) setError(message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const allocated = Number(person?.budgetValue ?? 0);
  const spent = Number(person?.totalExpnese ?? person?.totalExpense ?? 0);
  const remaining = allocated - spent;
  const pct =
    allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0;

  const cards = [
    {
      label: "Allocated",
      value: allocated,
      hint: "Your personal budget",
      Icon: Wallet,
    },
    {
      label: "Spent",
      value: spent,
      hint: "Your expenses so far",
      Icon: TrendingDown,
    },
    {
      label: "Remaining",
      value: remaining,
      hint:
        allocated === 0 ? "Ask your manager to allocate" : "Still available",
      Icon: PiggyBank,
    },
  ];

  return (
    <section className="space-y-4">
      {error && <p className={errorCls}>{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, hint, Icon }) => (
          <div key={label} className={cardCls}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-400">{label}</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold">${value}</p>
            <p className="mt-1 text-xs text-zinc-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className={cardCls}>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">Budget used</span>
          <span className="text-zinc-400">{pct}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <Expenses currentUserId={person?.userId ?? null} onChanged={load} />
    </section>
  );
}

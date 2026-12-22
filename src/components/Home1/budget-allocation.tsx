"use client";

import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { BudgetPerson, User } from "@/lib/types";
import { errorCls, inputCls, labelCls } from "@/lib/ui";
import { useAsyncAction } from "@/lib/use-async-action";

export function BudgetAllocation({
  currentUserId = null,
  currentUserName = "",
  onChanged,
}: {
  currentUserId?: number | null;
  currentUserName?: string;
  onChanged?: () => void | Promise<void>;
} = {}) {
  const [users, setUsers] = useState<User[]>([]);
  const [budgetPeople, setBudgetPeople] = useState<BudgetPerson[]>([]);
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("");
  const { busy, error, setError, perform } = useAsyncAction();

  const load = useCallback(async () => {
    setError("");
    const [usersResult, budgetsResult] = await Promise.allSettled([
      apiFetch<User[]>("/User"),
      apiFetch<BudgetPerson[]>("/BudgetPerson"),
    ]);
    setUsers(
      usersResult.status === "fulfilled" ? (usersResult.value ?? []) : [],
    );
    setBudgetPeople(
      budgetsResult.status === "fulfilled" ? (budgetsResult.value ?? []) : [],
    );
    const failed =
      usersResult.status === "rejected"
        ? usersResult
        : budgetsResult.status === "rejected"
          ? budgetsResult
          : null;
    if (failed?.status === "rejected") {
      setError(errorMessage(failed.reason, "Could not load budgets"));
    }
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function refresh() {
    await load();
    await onChanged?.();
  }

  function personFor(id: number) {
    return budgetPeople.find((person) => person.userId === id);
  }

  async function allocate(event: FormEvent) {
    event.preventDefault();
    if (!userId || busy) return;

    const id = Number(userId);
    const existing = personFor(id);
    const budgetValue = Number(amount || 0);
    const body = JSON.stringify(
      existing ? { budgetValue } : { budgetValue, userId: id },
    );

    const saved = await perform(
      () =>
        existing
          ? apiFetch(`/BudgetPerson/${id}`, { method: "PATCH", body })
          : apiFetch("/BudgetPerson", { method: "POST", body }),
      refresh,
    );
    if (saved !== null) {
      setUserId("");
      setAmount("");
    }
  }

  async function remove(id: number) {
    await perform(
      () => apiFetch(`/BudgetPerson/${id}`, { method: "DELETE" }),
      refresh,
    );
  }

  const allUsers =
    currentUserId && !users.some((user) => user.id === currentUserId)
      ? [
          { id: currentUserId, userName: currentUserName || "Director" },
          ...users,
        ]
      : users;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-2xl shadow-black/20 backdrop-blur-sm">
      <header className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Wallet className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Budget per person
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            Allocate budget to yourself and your team. The backend blocks
            over-allocation.
          </p>
        </div>
      </header>

      {error && <p className={`mb-4 ${errorCls}`}>{error}</p>}

      <form onSubmit={allocate} className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="budget-person" className={labelCls}>
            Person
          </label>
          <select
            id="budget-person"
            required
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className={inputCls}
          >
            <option value="">Select person</option>
            {allUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.userName}
                {user.id === currentUserId ? " (you)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full max-w-xs flex-1">
          <label htmlFor="budget-amount" className={labelCls}>
            Budget amount ($)
          </label>
          <input
            id="budget-amount"
            type="number"
            min="0"
            step="0.01"
            required
            placeholder="1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-500/90 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {busy
            ? "Saving..."
            : userId && personFor(Number(userId))
              ? "Update"
              : "Allocate"}
        </button>
      </form>

      <div className="mt-5 space-y-2">
        {allUsers.map((user) => {
          const person = personFor(user.id);
          const allocated = Number(person?.budgetValue ?? 0);
          const spent = Number(
            person?.totalExpnese ?? person?.totalExpense ?? 0,
          );
          const remaining = allocated - spent;
          const pct =
            allocated > 0
              ? Math.min(100, Math.round((spent / allocated) * 100))
              : 0;
          const isSelf = user.id === currentUserId;

          return (
            <article
              key={user.id}
              className={`rounded-xl border bg-black/20 p-3 transition hover:border-emerald-500/40 ${
                isSelf ? "border-emerald-500/40" : "border-zinc-800"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-semibold text-emerald-400">
                    {user.userName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{user.userName}</span>
                      {isSelf && (
                        <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400">
                          You
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Allocated ${allocated} · Spent ${spent} · Remaining $
                      {remaining}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-200 transition hover:border-emerald-500 hover:text-emerald-400"
                    onClick={() => {
                      setUserId(String(user.id));
                      setAmount(String(allocated));
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  {person && (
                    <button
                      type="button"
                      disabled={busy}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs text-red-400 transition hover:bg-red-500/10 disabled:opacity-60"
                      onClick={() => void remove(user.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </article>
          );
        })}

        {allUsers.length === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-700 p-6 text-center text-sm text-zinc-400">
            No people yet. Add an employee first.
          </p>
        )}
      </div>
    </section>
  );
}

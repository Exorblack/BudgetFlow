"use client";

import {
  Building2,
  CircleDollarSign,
  Pencil,
  Trash2,
  TrendingDown,
  Users,
  Wallet,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { Entity, ManagerDashboard, User } from "@/lib/types";
import { cardCls, inputCls, primaryBtnCls } from "@/lib/ui";
import { useAsyncAction } from "@/lib/use-async-action";
import { BudgetAllocation } from "./budget-allocation";
import { EntityExpenses } from "./entity-expenses";
import { Expenses } from "./expenses";
import { InitialSetup } from "./initial-setup";

export function DirectorDashboard({
  currentUserId = null,
  currentUserName = "",
}: {
  currentUserId?: number | null;
  currentUserName?: string;
} = {}) {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [dashboard, setDashboard] = useState<ManagerDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const { busy, error, setError, perform } = useAsyncAction();

  const [entityForm, setEntityForm] = useState({
    id: null as number | null,
    name: "",
    budget: "",
  });
  const [userForm, setUserForm] = useState({
    id: null as number | null,
    name: "",
    password: "",
  });

  const load = useCallback(async () => {
    setError("");
    try {
      // Entity is critical; users/dashboard are best-effort so one
      // failing endpoint doesn't blank the whole page.
      const loadedEntities = (await apiFetch<Entity[]>("/Entity")) ?? [];
      setEntities(loadedEntities);

      const [usersResult, dashboardResult] = await Promise.allSettled([
        apiFetch<User[]>("/User"),
        loadedEntities.length > 0
          ? apiFetch<ManagerDashboard>("/Dashboard")
          : Promise.resolve(null),
      ]);

      setUsers(
        usersResult.status === "fulfilled" ? (usersResult.value ?? []) : [],
      );
      setDashboard(
        dashboardResult.status === "fulfilled" ? dashboardResult.value : null,
      );

      const failed = [usersResult, dashboardResult].find(
        (result) => result.status === "rejected",
      );
      if (failed?.status === "rejected") {
        setError(errorMessage(failed.reason, "Could not load all data"));
      }
    } catch (err) {
      setError(errorMessage(err, "Could not load data"));
    } finally {
      setLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveEntity(event: FormEvent) {
    event.preventDefault();
    if (!entityForm.id) return;

    const body = JSON.stringify({
      entityName: entityForm.name,
      entityBudgetValue: Number(entityForm.budget || 0),
    });

    if (
      await perform(
        () => apiFetch(`/Entity/${entityForm.id}`, { method: "PATCH", body }),
        load,
      )
    ) {
      setEntityForm({ id: null, name: "", budget: "" });
    }
  }

  async function saveUser(event: FormEvent) {
    event.preventDefault();
    const id = userForm.id;
    const body = JSON.stringify(
      id
        ? {
            userName: userForm.name,
            password: userForm.password || null,
          }
        : { userName: userForm.name, password: userForm.password },
    );

    if (
      await perform(
        () =>
          id
            ? apiFetch(`/User/${id}`, { method: "PATCH", body })
            : apiFetch("/User", { method: "POST", body }),
        load,
      )
    ) {
      setUserForm({ id: null, name: "", password: "" });
    }
  }

  if (loading) {
    return <section className="text-sm text-zinc-400">Loading...</section>;
  }

  if (entities.length === 0) return <InitialSetup onCreated={load} />;

  const currentEntity = entities[0];
  const totalBudget =
    Number(currentEntity.entityBudgetValue || 0) ||
    Number(dashboard?.totalAllocated || 0);
  const entitySpent = Number(currentEntity.entityTotalExpense ?? 0);
  const personalSpent = Number(dashboard?.totalPersonalExpenses ?? 0);
  // Prefer the backend's remaining budget when it sends one; otherwise
  // spent = entity expenses + everyone's personal expenses.
  const totalSpent =
    totalBudget > 0 && dashboard?.remainingBudget != null
      ? totalBudget - Number(dashboard.remainingBudget)
      : entitySpent + personalSpent;
  const remaining = totalBudget - totalSpent;
  const employeeCount = dashboard?.numberOfEmployees ?? users.length;
  const percentage =
    totalBudget > 0
      ? Math.min(100, Math.round((totalSpent / totalBudget) * 100))
      : 0;

  return (
    <section className="space-y-5">
      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-gradient-to-r from-emerald-500/10 via-zinc-900/80 to-zinc-900/80 p-5 shadow-2xl shadow-black/20">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Director · one entity
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              {currentEntity.entityName}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              One company. One budget. Shared with your team.
            </p>
          </div>
        </div>
        <p className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          {totalBudget === 0 ? "Budget not set" : `${percentage}% used`}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total budget",
            value: `$${totalBudget}`,
            hint: "Company allocation",
            Icon: Wallet,
          },
          {
            label: "Remaining",
            value: `$${remaining}`,
            hint: "Available balance",
            Icon: CircleDollarSign,
          },
          {
            label: "Spent",
            value: `$${totalSpent}`,
            hint: "Entity + personal expenses",
            Icon: TrendingDown,
          },
          {
            label: "Employees",
            value: `${employeeCount}`,
            hint: "Team access",
            Icon: Users,
          },
        ].map(({ label, value, hint, Icon }) => (
          <div key={label} className={cardCls}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-400">{label}</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-zinc-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className={cardCls}>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-medium">Budget progress</span>
          <span className="text-zinc-400">{percentage}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)] transition-all duration-700"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          {totalBudget === 0
            ? "Edit entity to add an allocation."
            : `${remaining} remaining of ${totalBudget}`}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${cardCls} lg:col-span-1`}>
          <h3 className="mb-4 text-lg font-semibold">Entity</h3>
          {entityForm.id ? (
            <form onSubmit={saveEntity} className="space-y-3">
              <div>
                <label
                  htmlFor="entity-name"
                  className="mb-1.5 block text-xs font-medium text-zinc-400"
                >
                  Entity name
                </label>
                <input
                  id="entity-name"
                  className={inputCls}
                  placeholder="e.g. Ads"
                  required
                  value={entityForm.name}
                  onChange={(e) =>
                    setEntityForm({ ...entityForm, name: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  htmlFor="entity-budget"
                  className="mb-1.5 block text-xs font-medium text-zinc-400"
                >
                  Total budget ($)
                </label>
                <input
                  id="entity-budget"
                  className={inputCls}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="60000"
                  required
                  value={entityForm.budget}
                  onChange={(e) =>
                    setEntityForm({ ...entityForm, budget: e.target.value })
                  }
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className={`${primaryBtnCls} disabled:opacity-60`}
                >
                  {busy ? "Saving..." : "Save changes"}
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm"
                  onClick={() =>
                    setEntityForm({ id: null, name: "", budget: "" })
                  }
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-zinc-400">
                Update your only entity name or total budget.
              </p>
              <button
                type="button"
                className={`${primaryBtnCls} inline-flex items-center gap-2`}
                onClick={() =>
                  setEntityForm({
                    id: currentEntity.id,
                    name: currentEntity.entityName,
                    budget: String(currentEntity.entityBudgetValue),
                  })
                }
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Edit entity
              </button>
              <button
                type="button"
                className="ml-2 inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                onClick={() => {
                  if (users.length > 0) {
                    setError(
                      "This entity still has employees. Delete all employees (and their budgets and expenses) first, then delete the entity.",
                    );
                    return;
                  }
                  if (
                    !window.confirm(
                      `Delete "${currentEntity.entityName}"? This can't be undone.`,
                    )
                  ) {
                    return;
                  }
                  void perform(
                    () =>
                      apiFetch(`/Entity/${currentEntity.id}`, {
                        method: "DELETE",
                      }),
                    load,
                  );
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </button>
            </div>
          )}
        </div>

        <form onSubmit={saveUser} className={`${cardCls} space-y-3`}>
          <h3 className="text-lg font-semibold">
            {userForm.id ? "Edit employee" : "Add employee"}
          </h3>
          <div>
            <label
              htmlFor="employee-name"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Username
            </label>
            <input
              id="employee-name"
              className={inputCls}
              placeholder="e.g. sara"
              required
              value={userForm.name}
              onChange={(e) =>
                setUserForm({ ...userForm, name: e.target.value })
              }
            />
          </div>
          <div>
            <label
              htmlFor="employee-password"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Password
            </label>
            <input
              id="employee-password"
              className={inputCls}
              type="password"
              placeholder={userForm.id ? "New password (optional)" : "Password"}
              required={!userForm.id}
              value={userForm.password}
              onChange={(e) =>
                setUserForm({ ...userForm, password: e.target.value })
              }
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className={`${primaryBtnCls} disabled:opacity-60`}
            >
              {busy ? "Saving..." : userForm.id ? "Save" : "Add"}
            </button>
            {userForm.id && (
              <button
                type="button"
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm"
                onClick={() =>
                  setUserForm({ id: null, name: "", password: "" })
                }
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className={cardCls}>
          <h3 className="mb-4 text-lg font-semibold">Employees</h3>
          <div className="space-y-2">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-black/20 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-semibold text-emerald-400">
                    {user.userName.charAt(0).toUpperCase()}
                  </span>
                  <p className="font-medium">{user.userName}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="text-sm text-emerald-400"
                    onClick={() =>
                      setUserForm({
                        id: user.id,
                        name: user.userName,
                        password: "",
                      })
                    }
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-sm text-red-400"
                    onClick={() => {
                      if (
                        !window.confirm(`Delete employee "${user.userName}"?`)
                      ) {
                        return;
                      }
                      void perform(
                        () =>
                          apiFetch(`/User/${user.id}`, { method: "DELETE" }),
                        load,
                      );
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {users.length === 0 && (
              <p className="text-sm text-zinc-400">No users.</p>
            )}
          </div>
        </div>
      </div>

      <BudgetAllocation
        currentUserId={currentUserId ?? currentEntity.managerId ?? null}
        currentUserName={currentUserName || "Director"}
        onChanged={load}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Expenses
          currentUserId={currentUserId ?? currentEntity.managerId ?? null}
          onChanged={load}
        />
        <EntityExpenses onChanged={load} />
      </div>
    </section>
  );
}

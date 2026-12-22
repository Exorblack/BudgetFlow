"use client";

import {
  Building2,
  CalendarDays,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { Category, EntityExpense } from "@/lib/types";
import { errorCls, inputCls, labelCls } from "@/lib/ui";
import { useAsyncAction } from "@/lib/use-async-action";

type ExpenseForm = {
  id: number | null;
  name: string;
  amount: string;
  categoryId: string;
  timeStamp: string;
};

const emptyForm: ExpenseForm = {
  id: null,
  name: "",
  amount: "",
  categoryId: "",
  timeStamp: "",
};

export function EntityExpenses({
  onChanged,
}: {
  onChanged: () => void | Promise<void>;
}) {
  const [expenses, setExpenses] = useState<EntityExpense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ExpenseForm>(emptyForm);
  const [newCategory, setNewCategory] = useState("");
  const { busy, error, setError, perform } = useAsyncAction();

  const load = useCallback(async () => {
    setError("");
    const [expensesResult, categoriesResult] = await Promise.allSettled([
      apiFetch<EntityExpense[]>("/EntityExpense"),
      apiFetch<Category[]>("/Category"),
    ]);
    setExpenses(
      expensesResult.status === "fulfilled" ? (expensesResult.value ?? []) : [],
    );
    setCategories(
      categoriesResult.status === "fulfilled"
        ? (categoriesResult.value ?? [])
        : [],
    );
    const failed =
      expensesResult.status === "rejected"
        ? expensesResult
        : categoriesResult.status === "rejected"
          ? categoriesResult
          : null;
    if (failed?.status === "rejected") {
      setError(errorMessage(failed.reason, "Could not load expenses"));
    }
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function refresh() {
    await load();
    await onChanged();
  }

  async function saveExpense(event: FormEvent) {
    event.preventDefault();

    const id = form.id;
    const body = JSON.stringify({
      name: form.name,
      amount: Number(form.amount || 0),
      categoryId: Number(form.categoryId),
      timeStamp: form.timeStamp || new Date().toISOString(),
    });

    const saved = await perform(
      () =>
        id
          ? apiFetch<EntityExpense>(`/EntityExpense/${id}`, {
              method: "PATCH",
              body,
            })
          : apiFetch<EntityExpense>("/EntityExpense", {
              method: "POST",
              body,
            }),
      refresh,
    );
    if (!saved) return;

    setForm(emptyForm);
    if (saved && typeof saved === "object" && saved.id) {
      setExpenses((prev) =>
        prev.some((expense) => expense.id === saved.id)
          ? prev.map((expense) => (expense.id === saved.id ? saved : expense))
          : [saved, ...prev],
      );
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    const catName = newCategory.trim();
    if (!catName) return;

    if (
      await perform(
        () =>
          apiFetch("/Category", {
            method: "POST",
            body: JSON.stringify({ catName }),
          }),
        refresh,
      )
    ) {
      setNewCategory("");
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 shadow-2xl shadow-black/20 backdrop-blur-sm">
      <header className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Entity expenses
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            Company costs like rent and fees, paid from the entity budget.
          </p>
        </div>
      </header>

      {error && <p className={`mb-4 ${errorCls}`}>{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={saveExpense} className="space-y-3">
          <h3 className="font-semibold">
            {form.id ? "Edit expense" : "Add expense"}
          </h3>

          <div>
            <label htmlFor="entity-expense-name" className={labelCls}>
              Name
            </label>
            <input
              id="entity-expense-name"
              className={inputCls}
              placeholder="e.g. Monthly rent"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="entity-expense-amount" className={labelCls}>
                Amount ($)
              </label>
              <input
                id="entity-expense-amount"
                className={inputCls}
                type="number"
                min="0"
                step="0.01"
                placeholder="500"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="entity-expense-category" className={labelCls}>
                Category
              </label>
              <select
                id="entity-expense-category"
                className={inputCls}
                required
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
              >
                <option value="">
                  {categories.length === 0
                    ? "No categories yet"
                    : "Select category"}
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.catName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="entity-expense-date" className={labelCls}>
              Date &amp; time
            </label>
            <input
              id="entity-expense-date"
              className={inputCls}
              type="datetime-local"
              value={form.timeStamp ? form.timeStamp.slice(0, 16) : ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  timeStamp: e.target.value
                    ? new Date(e.target.value).toISOString()
                    : "",
                })
              }
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-500/90 disabled:opacity-60"
            >
              {form.id ? (
                <Pencil className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {busy ? "Saving..." : form.id ? "Save changes" : "Add expense"}
            </button>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(emptyForm)}
                className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 hover:text-white"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          <form onSubmit={addCategory} className="space-y-3">
            <h3 className="font-semibold">Categories</h3>
            <div>
              <label htmlFor="new-category" className={labelCls}>
                New category
              </label>
              <input
                id="new-category"
                className={inputCls}
                placeholder="e.g. Housing"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-200 transition hover:border-emerald-500 hover:text-white disabled:opacity-60"
            >
              <Tag className="h-4 w-4" aria-hidden="true" />
              {busy ? "Adding..." : "Add category"}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <span
                key={category.id}
                className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400"
              >
                {category.catName}
              </span>
            ))}
            {categories.length === 0 && (
              <p className="text-sm text-zinc-500">No categories yet.</p>
            )}
          </div>
        </div>

        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
          <h3 className="font-semibold">Recent expenses</h3>
          {expenses.map((expense) => (
            <article
              key={expense.id}
              className="rounded-xl border border-zinc-800 bg-black/20 p-3 text-sm transition hover:border-emerald-500/40"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="truncate font-medium">{expense.name}</p>
                <p className="shrink-0 font-mono font-semibold text-emerald-400">
                  ${expense.amount}
                </p>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-400">
                  {expense.catName || `Category ${expense.categoryId}`}
                </span>
                {expense.timeStamp && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" aria-hidden="true" />
                    {new Date(expense.timeStamp).toLocaleString()}
                  </span>
                )}
              </p>
              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-emerald-400 transition hover:text-emerald-300"
                  onClick={() =>
                    setForm({
                      id: expense.id,
                      name: expense.name,
                      amount: String(expense.amount),
                      categoryId: String(expense.categoryId),
                      timeStamp: expense.timeStamp ?? "",
                    })
                  }
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-red-400 transition hover:text-red-300"
                  onClick={() =>
                    void perform(
                      () =>
                        apiFetch(`/EntityExpense/${expense.id}`, {
                          method: "DELETE",
                        }),
                      refresh,
                    )
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </article>
          ))}
          {expenses.length === 0 && (
            <div className="rounded-xl border border-dashed border-zinc-700 p-6 text-center">
              <Building2
                className="mx-auto h-6 w-6 text-zinc-500"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm text-zinc-400">
                No entity expenses yet.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

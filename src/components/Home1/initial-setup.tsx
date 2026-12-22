"use client";

import { type FormEvent, useState } from "react";
import { apiFetch } from "@/lib/api";
import { inputCls } from "@/lib/ui";
import { useAsyncAction } from "@/lib/use-async-action";

export function InitialSetup({
  onCreated,
}: {
  onCreated: () => Promise<void>;
}) {
  const [entityName, setEntityName] = useState("");
  const [budget, setBudget] = useState("");
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, perform } = useAsyncAction();

  async function createFirst(event: FormEvent) {
    event.preventDefault();

    await perform(async () => {
      await apiFetch("/Entity", {
        method: "POST",
        body: JSON.stringify({
          entityName,
          entityBudgetValue: Number(budget || 0),
        }),
      });

      if (userName) {
        await apiFetch("/User", {
          method: "POST",
          body: JSON.stringify({ userName, password }),
        });
      }
    }, onCreated);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <form
        onSubmit={createFirst}
        className="w-full max-w-md space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl"
      >
        <h2 className="text-xl font-semibold">Create entity</h2>
        <p className="text-sm text-zinc-400">
          Create a company, then add users.
        </p>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <input
          className={inputCls}
          placeholder="Entity name"
          required
          value={entityName}
          onChange={(e) => setEntityName(e.target.value)}
        />
        <input
          className={inputCls}
          type="number"
          min="0"
          step="0.01"
          placeholder="Budget"
          required
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
        <input
          className={inputCls}
          placeholder="Employee username (optional)"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
        />
        <input
          className={inputCls}
          type="password"
          placeholder="Employee password"
          required={Boolean(userName)}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-black hover:bg-emerald-500/90 disabled:opacity-60"
        >
          {busy ? "Creating..." : "Add entity"}
        </button>
      </form>
    </div>
  );
}

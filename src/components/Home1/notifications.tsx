"use client";

import { Bell, BellRing, CheckCheck, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { AppNotification, BudgetPerson } from "@/lib/types";
import { useAsyncAction } from "@/lib/use-async-action";

// Backend sends UTC timestamps without a timezone suffix
// (e.g. "2026-12-20T12:33:46.0745046"), so treat them as UTC.
function parseDate(value: string): Date {
  const trimmed = value.trim();
  const hasTimezone = /(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  return new Date(hasTimezone ? trimmed : `${trimmed}Z`);
}

function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - parseDate(date).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export function Notifications({
  userName = "",
  role = "",
}: {
  userName?: string;
  role?: string;
}) {
  const isManager = role === "Manager";
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const { busy, perform } = useAsyncAction();

  function saveLocal(next: AppNotification[]) {
    localStorage.setItem(
      `bf-notifications:${userName || "user"}`,
      JSON.stringify(next),
    );
    setItems(next);
    setUnread(next.filter((item) => !item.isRead).length);
  }

  const load = useCallback(async () => {
    setError("");

    if (isManager) {
      const [listResult, countResult] = await Promise.allSettled([
        apiFetch<AppNotification[]>("/Notification"),
        apiFetch<{ unreadCount: number }>("/Notification/unread-count"),
      ]);
      if (listResult.status === "fulfilled") {
        const hidden = new Set<number>(
          JSON.parse(
            localStorage.getItem(
              `bf-hidden-notifications:${userName || "user"}`,
            ) ?? "[]",
          ) as number[],
        );
        const visible = (listResult.value ?? []).filter(
          (item) => !hidden.has(item.id),
        );
        setItems(visible);
        setUnread(visible.filter((item) => !item.isRead).length);
      } else if (countResult.status === "fulfilled") {
        setUnread(countResult.value?.unreadCount ?? 0);
      }
      const failed =
        listResult.status === "rejected"
          ? listResult
          : countResult.status === "rejected"
            ? countResult
            : null;
      if (failed?.status === "rejected") {
        setError(errorMessage(failed.reason, "Could not load notifications"));
      }
      return;
    }

    // Employees: the backend notifications endpoint is director-only, so
    // watch the employee's own budget and notify when the manager changes it.
    const notificationsKey = `bf-notifications:${userName || "user"}`;
    const budgetStorageKey = `bf-budget:${userName || "user"}`;

    let locals: AppNotification[] = [];
    try {
      const raw = localStorage.getItem(notificationsKey);
      locals = raw ? (JSON.parse(raw) as AppNotification[]) : [];
    } catch {
      locals = [];
    }

    let allocated: number | null = null;
    try {
      const data = await apiFetch<BudgetPerson | BudgetPerson[]>(
        "/BudgetPerson",
      );
      const mine = Array.isArray(data) ? data[0] : data;
      allocated = Number(mine?.budgetValue ?? 0);
    } catch (err) {
      const message = errorMessage(err, "Could not load notifications");
      if (!/not found/i.test(message)) setError(message);
    }

    if (allocated !== null) {
      const previous = localStorage.getItem(budgetStorageKey);
      const changed =
        previous === null ? allocated > 0 : Number(previous) !== allocated;

      if (changed) {
        locals.unshift({
          id: Date.now(),
          title: "Budget updated",
          message: `Your manager set your budget to $${allocated}.`,
          type: 0,
          relatedExpenseId: null,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem(notificationsKey, JSON.stringify(locals));
      }
      localStorage.setItem(budgetStorageKey, String(allocated));
    }

    setItems(locals);
    setUnread(locals.filter((item) => !item.isRead).length);
  }, [isManager, userName]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  async function markRead(id: number) {
    if (!isManager) {
      saveLocal(
        items.map((item) =>
          item.id === id ? { ...item, isRead: true } : item,
        ),
      );
      return;
    }
    await perform(
      () => apiFetch(`/Notification/${id}/read`, { method: "PATCH" }),
      load,
    );
  }

  function dismiss(id: number) {
    // Director: backend has no delete endpoint, so remember hidden ids.
    // Employee: notifications only exist locally, so just remove them.
    if (isManager) {
      const key = `bf-hidden-notifications:${userName || "user"}`;
      const hidden = new Set<number>(
        JSON.parse(localStorage.getItem(key) ?? "[]") as number[],
      );
      hidden.add(id);
      localStorage.setItem(key, JSON.stringify([...hidden]));
    }
    saveLocal(items.filter((item) => item.id !== id));
  }

  async function markAllRead() {
    if (!isManager) {
      saveLocal(items.map((item) => ({ ...item, isRead: true })));
      return;
    }
    await perform(
      () => apiFetch("/Notification/read-all", { method: "PATCH" }),
      load,
    );
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Notifications"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 transition hover:border-emerald-500 hover:text-emerald-400"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-bold text-black shadow-lg shadow-emerald-500/40">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <section className="absolute right-0 top-full z-50 mt-2 flex max-h-[28rem] w-80 flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
          <header className="flex items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold">Notifications</h3>
              <p className="text-xs text-zinc-500">
                {unread === 0 ? "You're all caught up" : `${unread} unread`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy || unread === 0}
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-500 hover:text-emerald-400 disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition hover:border-zinc-500 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {error && (
            <p className="border-b border-zinc-800 px-4 py-2 text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className={`group flex w-full gap-3 border-b border-zinc-800/60 px-4 py-3 transition ${
                  item.isRead ? "opacity-60" : "bg-emerald-500/5"
                }`}
              >
                <button
                  type="button"
                  disabled={busy || item.isRead}
                  onClick={() => void markRead(item.id)}
                  className="flex min-w-0 flex-1 gap-3 text-left"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.isRead ? "bg-zinc-700" : "bg-emerald-400"
                    }`}
                  />
                  <span className="min-w-0">
                    <span
                      className={`block text-sm ${item.isRead ? "text-zinc-300" : "font-medium text-zinc-100"}`}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-zinc-400">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[11px] text-zinc-500">
                      {timeAgo(item.createdAt)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => dismiss(item.id)}
                  aria-label={`Dismiss: ${item.title}`}
                  title="Dismiss"
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-800 hover:text-red-400 disabled:opacity-50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}

            {items.length === 0 && !error && (
              <div className="px-4 py-10 text-center">
                <BellRing
                  className="mx-auto h-6 w-6 text-zinc-500"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm text-zinc-400">
                  No notifications yet.
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Budget allocations and expenses will show up here.
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

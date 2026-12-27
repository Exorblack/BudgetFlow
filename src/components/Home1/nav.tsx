import { LogInIcon } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { safeDecodeHeader } from "@/lib/auth";
import { NavAccount } from "./nav-account";
import { Notifications } from "./notifications";

export default async function Nav() {
  const requestHeaders = await headers();
  const name = safeDecodeHeader(requestHeaders.get("x-user-name"));
  const role = requestHeaders.get("x-user-role") ?? "";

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

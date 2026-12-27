"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { setCookie, setToken } from "@/lib/cookies";
import { DEMO_ENABLED, findDemoUser } from "@/lib/demo";

interface logres {
  token?: string;
  Token?: string;
  accessToken?: string;
  name?: string;
  userName?: string;
  username?: string;
  role?: string;
  roleName?: string;
  RoleName?: string;
}

export default function Login() {
  const router = useRouter();
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    // Seed demo (no backend needed): director/demo123 + employee/employee123.
    const demoUser = apiUrl === "" ? findDemoUser(username, password) : null;
    if (demoUser) {
      setToken("demo-token");
      setCookie("name", demoUser.displayName);
      setCookie("role", demoUser.role);
      router.push("/Dashboard");
      router.refresh();
      return;
    }

    try {
      const res = await fetch(`${apiUrl}/Auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: username, password }),
      });

      if (!res.ok) throw new Error("Invalid username or password");

      const data = (await res.json()) as logres;
      const token = data.token ?? data.Token ?? data.accessToken ?? "";

      if (token) {
        const name = data.name || data.userName || data.username || username;
        const role = data.role || data.roleName || data.RoleName || "";

        setToken(token);
        setCookie("name", name);
        if (role) setCookie("role", role);
      }

      router.push("/Dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Can't reach the server. Is the API running?"
          : err instanceof Error
            ? err.message
            : "Login failed",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mt-64 flex items-center justify-center px-4 py-8 text-white sm:px-6">
      <div className="max-h-screen w-full max-w-sm overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-2xl backdrop-blur-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Team Budget Control, Simplified
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="username" className="block text-sm font-medium">
              username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white transition focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white transition focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full cursor-pointer rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-black transition duration-700 hover:bg-emerald-500/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Logging in..." : "Log in"}
          </button>
        </form>

        {DEMO_ENABLED && apiUrl === "" && (
          <div className="mt-4 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs leading-relaxed text-emerald-300">
            <p className="font-semibold">Demo accounts (no backend needed):</p>
            <p className="mt-1">
              Director — <span className="font-mono">demo</span> /{" "}
              <span className="font-mono">demo123</span>
            </p>
            <p>
              Employee — <span className="font-mono">employee</span> /{" "}
              <span className="font-mono">employee123</span>
            </p>
          </div>
        )}

        <p className="mt-4 text-sm text-zinc-400">
          <Link href="/" className="text-emerald-400 hover:underline">
            Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}

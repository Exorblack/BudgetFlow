import { getToken } from "@/lib/cookies";
import { demoFetch } from "@/lib/demo-data";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

function fallbackMessage(status: number): string {
  if (status === 401) return "Session expired. Please log in again.";
  if (status === 403) return "You don't have permission for this.";
  if (status === 404) return "Not found.";
  return `Request failed (${status}).`;
}

// Turn raw backend/EF messages into something a user can understand.
function friendlyMessage(status: number, detail: string): string {
  const text = detail.toLowerCase();

  if (
    text.includes("an error occurred while saving the entity changes") ||
    text.includes("conflicting with the") ||
    text.includes("foreign key")
  ) {
    return "This can't be deleted yet because other data still uses it. Delete its employees, budgets and expenses first.";
  }

  if (text.includes("value property of a nullable")) {
    return "Your account isn't linked to an entity yet. Create an entity first.";
  }

  return detail || fallbackMessage(status);
}

export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();

  // Seed demo session: serve fake data, no backend call.
  if (token === "demo-token") {
    await new Promise((resolve) => setTimeout(resolve, 120));
    return demoFetch<T>(path, init);
  }

  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error("Can't reach the server. Is the API running?");
  }

  const text = await res.text();

  if (!res.ok) {
    let message = fallbackMessage(res.status);
    try {
      const problem = JSON.parse(text) as { detail?: string; title?: string };
      message = friendlyMessage(
        res.status,
        problem.detail || problem.title || "",
      );
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }

  if (!text) return null as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    // Some endpoints (e.g. DELETE) return plain text like "Deleted successfully".
    return text as T;
  }
}

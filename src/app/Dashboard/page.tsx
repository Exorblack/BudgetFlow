import { headers } from "next/headers";
import { DirectorDashboard } from "@/components/Home1/director-dashboard";
import { EmployeeDashboard } from "@/components/Home1/employee-dashboard";
import { safeDecodeHeader } from "@/lib/auth";

export const instant = false;

export default async function Dashboard() {
  const requestHeaders = await headers();
  const role = requestHeaders.get("x-user-role") ?? "";
  const rawCurrentUserId = requestHeaders.get("x-user-id");
  const currentUserId = rawCurrentUserId
    ? Number(rawCurrentUserId) || null
    : null;
  const currentUserName = safeDecodeHeader(requestHeaders.get("x-user-name"));

  if (role === "Manager") {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <header className="mb-6">
          <p className="text-sm font-medium text-emerald-400">Director</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Dashboard
          </h1>
        </header>
        <DirectorDashboard
          currentUserId={currentUserId}
          currentUserName={currentUserName}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="text-sm font-medium text-emerald-400">Employee</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Dashboard
        </h1>
      </header>
      <EmployeeDashboard />
    </main>
  );
}

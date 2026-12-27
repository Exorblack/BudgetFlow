// Public seed demo login (browser-only, no backend needed).
// Real backend login is unchanged — demo only kicks in when
// NEXT_PUBLIC_API_URL is empty/unset, or the backend is unreachable.
// Disable anytime with NEXT_PUBLIC_DEMO=false.

export const DEMO_ENABLED = process.env.NEXT_PUBLIC_DEMO !== "false";

export type DemoUser = {
  userName: string;
  password: string;
  role: "Directior" | "User";
  displayName: string;
  entityId: number;
};

export const DEMO_USERS: DemoUser[] = [
  {
    userName: "demo",
    password: "demo123",
    role: "Directior",
    displayName: "demo",
    entityId: 1,
  },
  {
    userName: "employee",
    password: "employee123",
    role: "User",
    displayName: "employee",
    entityId: 1,
  },
];

export function findDemoUser(
  userName: string,
  password: string,
): DemoUser | null {
  if (!DEMO_ENABLED) return null;
  const u = userName.trim().toLowerCase();
  return (
    DEMO_USERS.find(
      (d) => d.userName.toLowerCase() === u && d.password === password,
    ) ?? null
  );
}

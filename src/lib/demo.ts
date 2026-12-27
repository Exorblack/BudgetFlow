export const DEMO_ENABLED = process.env.NEXT_PUBLIC_DEMO !== "false";

export type DemoUser = {
  userName: string;
  password: string;
  role: "Directior" | "User";
};

export const DEMO_USERS: DemoUser[] = [
  { userName: "demo", password: "demo123", role: "Directior" },
  { userName: "employee", password: "employee123", role: "User" },
];

export function findDemoUser(userName: string, password: string) {
  if (!DEMO_ENABLED) return null;
  const name = userName.trim().toLowerCase();
  return (
    DEMO_USERS.find(
      (u) => u.userName.toLowerCase() === name && u.password === password,
    ) ?? null
  );
}

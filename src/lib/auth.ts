export type JwtPayload = {
  name?: string;
  userName?: string;
  username?: string;
  Name?: string;
  UserName?: string;
  role?: string;
  Role?: string;
  roleName?: string;
  RoleName?: string;
  roleId?: number | string;
  RoleId?: number | string;
  [key: string]: unknown;
};

const key = () => process.env.JWT_KEY;

// Lax check used on the client (static Pages demo): the backend
// always re-validates the real token on every API call.
export function isValidJwt(token: string): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const payload = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(payload) as { exp?: number };
    return !data.exp || data.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export async function verifyJwt(
  token: string,
): Promise<Record<string, unknown> | null> {
  const secret = key();
  if (!secret || !token) return null;

  // Dynamic import: jsonwebtoken is Node-only and must not end up
  // in the client (static export) bundle.
  const { default: jwt } = await import("jsonwebtoken");

  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
    return typeof payload === "string" ? null : payload;
  } catch {
    return null;
  }
}

export async function signJwt(payload: object): Promise<string> {
  const secret = key();
  if (!secret) throw new Error("JWT KEY is not set");

  const { default: jwt } = await import("jsonwebtoken");
  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    expiresIn: "1h",
  });
}

export function normalizeRole(role?: string | null): string {
  const value = role?.trim().toLowerCase() ?? "";

  if (value === "directior") return "Manager";
  if (value === "user") return "Employee";

  return "";
}

export function safeDecodeHeader(value: string | null): string {
  if (!value) return "";

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

import jwt from "jsonwebtoken";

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

export function verifyJwt(token: string): JwtPayload | null {
  const secret = key();
  if (!secret || !token) return null;

  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });
    return typeof payload === "string" ? null : payload;
  } catch {
    return null;
  }
}

export function signJwt(payload: object): string {
  const secret = key();
  if (!secret) throw new Error("JWT KEY is not set");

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

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export type AuthUser = {
  id: number;
  userName: string;
  roleId: number;
  roleName: string;
  entityId: number | null;
};

const JWT_KEY = () => process.env.JWT_KEY ?? "";
const JWT_ISSUER = process.env.JWT_ISSUER ?? "ExpenseManagementAPI";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE ?? "ExpenseManagementClient";

export function signToken(user: {
  id: number;
  userName: string;
  roleName: string;
  roleId: number;
  entityId: number | null;
}): string {
  const secret = JWT_KEY();
  if (!secret) throw new Error("JWT_KEY is not set");

  return jwt.sign(
    {
      nameidentifier: String(user.id),
      name: user.userName,
      userName: user.userName,
      role: user.roleName,
      RoleId: user.roleId,
      EntityId: user.entityId,
    },
    secret,
    {
      algorithm: "HS256",
      expiresIn: "60m",
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );
}

export function verifyToken(token: string): Record<string, unknown> | null {
  const secret = JWT_KEY();
  if (!secret || !token) return null;
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    return typeof payload === "string" ? null : payload;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function checkPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function claimString(payload: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
}

export function userFromToken(token: string): {
  id: number;
  userName: string;
  roleName: string;
  entityId: number | null;
} | null {
  const payload = verifyToken(token);
  if (!payload) return null;

  const rawId =
    payload[
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"
    ] ??
    payload.nameidentifier ??
    payload.nameIdentifier ??
    payload.NameIdentifier ??
    payload.userId ??
    payload.UserId ??
    payload.id ??
    payload.Id ??
    payload.sub ??
    payload.nameid ??
    payload.nameId;
  const id = Number(rawId);
  if (!Number.isFinite(id) || id <= 0) return null;

  const roleName = claimString(payload, [
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role",
    "role",
    "Role",
    "roleName",
    "RoleName",
  ]);

  const rawEntityId = payload.EntityId ?? payload.entityId;
  const entityId =
    rawEntityId != null && rawEntityId !== ""
      ? Number(rawEntityId) || null
      : null;

  const userName = claimString(payload, [
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name",
    "name",
    "userName",
    "username",
    "Name",
    "UserName",
  ]);

  return { id, userName, roleName, entityId };
}

export function bearerToken(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
}

export function isManager(user: { roleName: string }): boolean {
  return user.roleName.trim().toLowerCase() === "directior";
}

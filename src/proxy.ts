import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { normalizeRole, verifyJwt } from "@/lib/auth";

function readRawClaim(payload: Record<string, unknown> | null, keys: string[]) {
  if (!payload) return undefined;

  const entries = Object.entries(payload);
  for (const key of keys) {
    const found = entries.find(
      ([entryKey]) => entryKey.toLowerCase() === key.toLowerCase(),
    );
    if (found) return found[1];
  }
  return undefined;
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get("token")?.value ?? "";
  const payload: Record<string, unknown> | null =
    token === "demo-token" ? { demo: true } : token ? verifyJwt(token) : null;
  const { pathname } = request.nextUrl;

  if (
    !payload &&
    (pathname === "/Dashboard" || pathname.startsWith("/Dashboard/"))
  ) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    payload &&
    (pathname === "/" ||
      pathname === "/login" ||
      pathname.startsWith("/login/"))
  ) {
    return NextResponse.redirect(new URL("/Dashboard", request.url));
  }

  const name = payload
    ? payload.name ||
      payload.userName ||
      payload.username ||
      payload.Name ||
      payload.UserName ||
      request.cookies.get("name")?.value ||
      ""
    : "";

  const rawRoleId = payload?.roleId ?? payload?.RoleId ?? payload?.role_id;
  const roleId =
    typeof rawRoleId === "number" ? rawRoleId : Number(rawRoleId ?? 0);

  let rawRole = payload
    ? payload.role ||
      payload.Role ||
      payload.roleName ||
      payload.RoleName ||
      request.cookies.get("role")?.value ||
      ""
    : "";

  if (!rawRole && payload) {
    if (roleId === 1) rawRole = "Directior";
    if (roleId === 2) rawRole = "User";
  }

  const role = payload ? normalizeRole(String(rawRole ?? "")) : "";
  const requestHeaders = new Headers(request.headers);

  if (name) requestHeaders.set("x-user-name", encodeURIComponent(String(name)));
  else requestHeaders.delete("x-user-name");

  const rawUserId = readRawClaim(payload, [
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier",
    "nameidentifier",
    "nameIdentifier",
    "NameIdentifier",
    "userId",
    "UserId",
    "id",
    "Id",
    "sub",
    "nameId",
    "nameid",
  ]);

  if (rawUserId !== undefined && rawUserId !== null && rawUserId !== "") {
    requestHeaders.set("x-user-id", String(rawUserId));
  } else requestHeaders.delete("x-user-id");

  if (role) requestHeaders.set("x-user-role", role);
  else requestHeaders.delete("x-user-role");

  if (payload) requestHeaders.set("authorization", `Bearer ${token}`);
  else requestHeaders.delete("authorization");

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/", "/login", "/login/:path*", "/Dashboard", "/Dashboard/:path*"],
};

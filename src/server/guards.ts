import { bearerToken, isManager, userFromToken } from "./auth";
import { ApiError } from "./errors";

export type CurrentUser = {
  id: number;
  userName: string;
  roleName: string;
  entityId: number | null;
};

const NAMEID_URI =
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";

export function requireUser(request: Request): CurrentUser {
  const token = bearerToken(request);
  const user = token ? userFromToken(token) : null;
  if (!user) throw new ApiError(401, "User is not authenticated.");
  return user;
}

export function requireManager(request: Request): CurrentUser {
  const user = requireUser(request);
  if (!isManager(user))
    throw new ApiError(403, "Only the director can do this.");
  return user;
}

export function tokenClaims(token: string) {
  const user = userFromToken(token);
  return user;
}

export { NAMEID_URI };

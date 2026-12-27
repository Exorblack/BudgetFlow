import { NextResponse } from "next/server";
import { checkPassword, signToken } from "@/server/auth";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userName?: string;
      password?: string;
    };

    const userName = body.userName?.trim() ?? "";
    const password = body.password ?? "";

    if (!userName || !password) {
      throw new ApiError(400, "Username and password are required.");
    }

    const rows = (await sql()`
      SELECT u.id, u.user_name, u.password_hash, u.role_id, u.entity_budget_id,
             r.role_name
      FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.user_name = ${userName}
    `) as Row[];

    if (rows.length === 0) {
      throw new ApiError(401, "Invalid username or password");
    }

    const user = rows[0] as {
      id: number;
      user_name: string;
      password_hash: string;
      role_id: number;
      entity_budget_id: number | null;
      role_name: string;
    };
    const ok = await checkPassword(password, user.password_hash);
    if (!ok) throw new ApiError(401, "Invalid username or password");

    const token = signToken({
      id: user.id,
      userName: user.user_name,
      roleName: user.role_name,
      roleId: user.role_id,
      entityId: user.entity_budget_id,
    });

    return NextResponse.json({
      token,
      userName: user.user_name,
      name: user.user_name,
      role: user.role_name,
      roleName: user.role_name,
      roleId: user.role_id,
    });
  } catch (err) {
    return handleError(err);
  }
}

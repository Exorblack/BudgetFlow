import { NextResponse } from "next/server";
import { hashPassword } from "@/server/auth";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager, requireUser } from "@/server/guards";

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const isManager = user.roleName.toLowerCase() === "directior";

    const rows = isManager
      ? await sql()`
          SELECT u.id, u.user_name, u.role_id, u.entity_budget_id, r.role_name
          FROM users u JOIN roles r ON r.id = u.role_id
          WHERE u.entity_budget_id = ${user.entityId}
             OR u.id = ${user.id}
          ORDER BY u.id`
      : await sql()`
          SELECT u.id, u.user_name, u.role_id, u.entity_budget_id, r.role_name
          FROM users u JOIN roles r ON r.id = u.role_id
          WHERE u.id = ${user.id}`;

    return NextResponse.json(
      asRows(rows).map((r: Row) => ({
        id: r.id,
        userName: r.user_name,
        roleId: r.role_id,
        roleName: r.role_name,
        entityBudgetId: r.entity_budget_id,
      })),
    );
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    const manager = requireManager(request);
    const body = (await request.json()) as {
      userName?: string;
      password?: string;
    };

    const userName = body.userName?.trim() ?? "";
    if (!userName || !body.password) {
      throw new ApiError(400, "Username and password are required.");
    }

    const existing = (await sql()`
      SELECT id FROM users WHERE user_name = ${userName}
    `) as Row[];
    if (existing.length > 0) {
      throw new ApiError(409, "This username is already taken.");
    }

    const hash = await hashPassword(body.password);
    const rows = (await sql()`
      INSERT INTO users (user_name, password_hash, role_id, entity_budget_id)
      VALUES (${userName}, ${hash}, 2, ${manager.entityId})
      RETURNING id, user_name, role_id, entity_budget_id
    `) as Row[];

    return NextResponse.json(
      {
        id: rows[0].id,
        userName: rows[0].user_name,
        roleId: rows[0].role_id,
        roleName: "User",
        entityBudgetId: rows[0].entity_budget_id,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleError(err);
  }
}

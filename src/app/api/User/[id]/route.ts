import { NextResponse } from "next/server";
import { hashPassword } from "@/server/auth";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager } from "@/server/guards";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const manager = requireManager(request);
    const { id } = await params;

    const rows = (await sql()`
      SELECT u.id, u.user_name, u.role_id, u.entity_budget_id, r.role_name
      FROM users u JOIN roles r ON r.id = u.role_id
      WHERE u.id = ${Number(id)} AND u.entity_budget_id = ${manager.entityId}
    `) as Row[];

    if (rows.length === 0) throw new ApiError(404, "User not found.");

    return NextResponse.json({
      id: rows[0].id,
      userName: rows[0].user_name,
      roleId: rows[0].role_id,
      roleName: rows[0].role_name,
      entityBudgetId: rows[0].entity_budget_id,
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const manager = requireManager(request);
    const { id } = await params;
    const targetId = Number(id);
    const body = (await request.json()) as {
      userName?: string | null;
      password?: string | null;
    };

    const existing = (await sql()`
      SELECT id, user_name FROM users
      WHERE id = ${targetId} AND entity_budget_id = ${manager.entityId}
    `) as Row[];
    if (existing.length === 0) throw new ApiError(404, "User not found.");

    const userName = body.userName ?? existing[0].user_name;
    let passwordHash: string | null = null;
    if (body.password) passwordHash = await hashPassword(body.password);

    const rows = (await sql()`
      UPDATE users
      SET user_name = ${userName},
          password_hash = COALESCE(${passwordHash}, password_hash)
      WHERE id = ${targetId}
      RETURNING id, user_name, role_id, entity_budget_id
    `) as Row[];

    return NextResponse.json({
      id: rows[0].id,
      userName: rows[0].user_name,
      roleId: rows[0].role_id,
      entityBudgetId: rows[0].entity_budget_id,
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const manager = requireManager(request);
    const { id } = await params;
    const targetId = Number(id);

    if (targetId === manager.id) {
      throw new ApiError(409, "You can't delete your own account.");
    }

    const existing = (await sql()`
      SELECT id FROM users
      WHERE id = ${targetId} AND entity_budget_id = ${manager.entityId}
    `) as Row[];
    if (existing.length === 0) throw new ApiError(404, "User not found.");

    await sql()`DELETE FROM users WHERE id = ${targetId}`;
    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

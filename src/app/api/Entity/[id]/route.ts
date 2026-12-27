import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager } from "@/server/guards";
import { syncEntityTotal } from "@/server/services";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = requireManager(request);
    const { id } = await params;
    const entityId = Number(id);
    const body = (await request.json()) as {
      entityName?: string | null;
      entityBudgetValue?: number | string | null;
      entityTotalExpense?: number | string | null;
    };

    const existing = (await sql()`
      SELECT id, entity_name, entity_budget_value, entity_total_expense
      FROM entities WHERE id = ${entityId} AND manager_id = ${user.id}
    `) as Row[];
    if (existing.length === 0) throw new ApiError(404, "Entity not found.");

    const name = body.entityName ?? existing[0].entity_name;
    const budget =
      body.entityBudgetValue != null
        ? Number(body.entityBudgetValue)
        : Number(existing[0].entity_budget_value);

    const rows = (await sql()`
      UPDATE entities
      SET entity_name = ${name}, entity_budget_value = ${budget}
      WHERE id = ${entityId}
      RETURNING id, entity_name, entity_budget_value, entity_total_expense, manager_id
    `) as Row[];

    return NextResponse.json({
      id: rows[0].id,
      entityName: rows[0].entity_name,
      entityBudgetValue: Number(rows[0].entity_budget_value),
      entityTotalExpense: Number(rows[0].entity_total_expense),
      managerId: rows[0].manager_id,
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
    const user = requireManager(request);
    const { id } = await params;
    const entityId = Number(id);

    const owned = (await sql()`
      SELECT id FROM entities WHERE id = ${entityId} AND manager_id = ${user.id}
    `) as Row[];
    if (owned.length === 0) throw new ApiError(404, "Entity not found.");

    const children = (await sql()`
      SELECT
        (SELECT COUNT(*) FROM users WHERE entity_budget_id = ${entityId}) AS users_count,
        (SELECT COUNT(*) FROM entity_expenses WHERE entity_id = ${entityId}) AS ee_count
    `) as Row[];

    if (
      Number(children[0].users_count) > 0 ||
      Number(children[0].ee_count) > 0
    ) {
      throw new ApiError(
        409,
        "This entity still has employees or expenses. Delete them first.",
      );
    }

    await sql()`UPDATE users SET entity_budget_id = NULL WHERE id = ${user.id}`;
    await sql()`DELETE FROM entities WHERE id = ${entityId}`;

    await syncEntityTotal(entityId).catch(() => undefined);
    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

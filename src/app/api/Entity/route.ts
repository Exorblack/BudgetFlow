import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager, requireUser } from "@/server/guards";
export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const rows =
      user.roleName.toLowerCase() === "directior"
        ? await sql()`
          SELECT id, entity_name, entity_budget_value, entity_total_expense, manager_id
          FROM entities WHERE manager_id = ${user.id} ORDER BY id`
        : await sql()`
          SELECT id, entity_name, entity_budget_value, entity_total_expense, manager_id
          FROM entities WHERE id = ${user.entityId} ORDER BY id`;

    return NextResponse.json(
      asRows(rows).map((r: Row) => ({
        id: r.id,
        entityName: r.entity_name,
        entityBudgetValue: Number(r.entity_budget_value),
        entityTotalExpense: Number(r.entity_total_expense),
        managerId: r.manager_id,
      })),
    );
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireManager(request);
    const body = (await request.json()) as {
      entityName?: string;
      entityBudgetValue?: number | string;
    };

    if (!body.entityName?.trim()) {
      throw new ApiError(400, "Entity name is required.");
    }

    const budget = Number(body.entityBudgetValue ?? 0);
    const rows = (await sql()`
      INSERT INTO entities (entity_name, entity_budget_value, manager_id)
      VALUES (${body.entityName.trim()}, ${budget}, ${user.id})
      RETURNING id, entity_name, entity_budget_value, entity_total_expense, manager_id
    `) as Row[];

    // Link the director to their new entity (if not linked yet).
    await sql()`
      UPDATE users SET entity_budget_id = ${rows[0].id}
      WHERE id = ${user.id} AND entity_budget_id IS NULL
    `;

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

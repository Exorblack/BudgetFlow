import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager, requireUser } from "@/server/guards";
import { assertAllocationFits, notify, userBudget } from "@/server/services";

function toDto(row: Row) {
  return {
    id: row.id,
    budgetValue: Number(row.budget_value),
    totalExpnese: Number(row.total_expense),
    totalExpense: Number(row.total_expense),
    userId: row.user_id,
  };
}

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const isManager = user.roleName.toLowerCase() === "directior";

    const rows = isManager
      ? await sql()`
          SELECT bp.id, bp.budget_value, bp.total_expense, bp.user_id
          FROM budget_persons bp
          JOIN users u ON u.id = bp.user_id
          WHERE u.entity_budget_id = ${user.entityId} OR u.id = ${user.id}
          ORDER BY bp.id`
      : await sql()`
          SELECT id, budget_value, total_expense, user_id
          FROM budget_persons WHERE user_id = ${user.id}`;

    return NextResponse.json(asRows(rows).map(toDto));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    const manager = requireManager(request);
    const body = (await request.json()) as {
      budgetValue?: number | string;
      userId?: number | string;
    };

    const targetId = Number(body.userId);
    const budgetValue = Number(body.budgetValue ?? 0);
    if (!Number.isFinite(targetId) || targetId <= 0) {
      throw new ApiError(400, "A valid user is required.");
    }

    const target = (await sql()`
      SELECT id, user_name FROM users
      WHERE id = ${targetId} AND entity_budget_id = ${manager.entityId}
    `) as Row[];
    const isSelf = targetId === manager.id;
    if (target.length === 0 && !isSelf) {
      throw new ApiError(404, "User not found in your entity.");
    }

    const existing = await userBudget(targetId);
    if (existing) {
      throw new ApiError(
        409,
        "This person already has a budget. Use PATCH to update it.",
      );
    }

    if (manager.entityId) {
      await assertAllocationFits(manager.entityId, budgetValue, 0);
    }

    const rows = (await sql()`
      INSERT INTO budget_persons (budget_value, total_expense, user_id)
      VALUES (${budgetValue}, 0, ${targetId})
      RETURNING id, budget_value, total_expense, user_id
    `) as Row[];

    if (!isSelf) {
      await notify(
        targetId,
        "Budget allocated",
        `Your manager set your budget to $${budgetValue}.`,
      );
    }

    return NextResponse.json(toDto(rows[0]));
  } catch (err) {
    return handleError(err);
  }
}

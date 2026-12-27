import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager } from "@/server/guards";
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const manager = requireManager(request);
    const { userId } = await params;
    const targetId = Number(userId);
    const body = (await request.json()) as {
      budgetValue?: number | string | null;
      totalExpense?: number | string | null;
    };

    const current = await userBudget(targetId);
    if (!current) throw new ApiError(404, "Budget not found.");

    const budgetValue =
      body.budgetValue != null ? Number(body.budgetValue) : current.allocated;

    if (manager.entityId) {
      await assertAllocationFits(
        manager.entityId,
        budgetValue,
        current.allocated,
      );
    }

    const rows = (await sql()`
      UPDATE budget_persons
      SET budget_value = ${budgetValue}
      WHERE user_id = ${targetId}
      RETURNING id, budget_value, total_expense, user_id
    `) as Row[];

    if (targetId !== manager.id) {
      await notify(
        targetId,
        "Budget updated",
        `Your manager set your budget to $${budgetValue}.`,
      );
    }

    return NextResponse.json(toDto(rows[0]));
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const manager = requireManager(request);
    const { userId } = await params;
    const targetId = Number(userId);

    const rows = (await sql()`
      DELETE FROM budget_persons WHERE user_id = ${targetId}
      RETURNING id
    `) as Row[];

    if (rows.length === 0) throw new ApiError(404, "Budget not found.");

    if (targetId !== manager.id) {
      await notify(
        targetId,
        "Budget removed",
        "Your manager removed your budget allocation.",
      );
    }

    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

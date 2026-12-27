import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";
import { syncUserTotal, userBudget } from "@/server/services";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = requireUser(request);
    const { id } = await params;
    const expenseId = Number(id);
    const body = (await request.json()) as {
      name?: string | null;
      amount?: number | string | null;
      timeStamp?: string | null;
      categoryId?: number | string | null;
    };

    const existing = (await sql()`
      SELECT id, name, amount, time_stamp, category_id, user_id
      FROM expenses WHERE id = ${expenseId} AND user_id = ${user.id}
    `) as Row[];
    if (existing.length === 0) throw new ApiError(404, "Expense not found.");

    const name = body.name ?? existing[0].name;
    const amount =
      body.amount != null ? Number(body.amount) : Number(existing[0].amount);
    const timeStamp = body.timeStamp ?? existing[0].time_stamp;
    const categoryId =
      body.categoryId != null
        ? Number(body.categoryId)
        : existing[0].category_id;

    // Editing up must still fit the caller's remaining budget.
    const budget = await userBudget(user.id);
    const delta = amount - Number(existing[0].amount);
    if (budget && delta > budget.remaining) {
      throw new ApiError(
        409,
        `Expense exceeds your remaining budget ($${budget.remaining}).`,
      );
    }

    const rows = (await sql()`
      UPDATE expenses
      SET name = ${name}, amount = ${amount},
          time_stamp = ${timeStamp}, category_id = ${categoryId}
      WHERE id = ${expenseId}
      RETURNING id, name, amount, time_stamp, category_id, user_id
    `) as Row[];

    await syncUserTotal(user.id);

    const joined = (await sql()`
      SELECT e.id, e.name, e.amount, e.time_stamp, e.category_id,
             e.user_id, c.cat_name, u.user_name
      FROM expenses e
      LEFT JOIN categories c ON c.id = e.category_id
      LEFT JOIN users u ON u.id = e.user_id
      WHERE e.id = ${expenseId}
    `) as Row[];

    const row = joined[0] ?? rows[0];
    return NextResponse.json({
      id: row.id,
      name: row.name,
      amount: Number(row.amount),
      timeStamp: row.time_stamp,
      categoryId: row.category_id,
      userId: row.user_id,
      catName: row.cat_name ?? "",
      userName: row.user_name ?? "",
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
    const user = requireUser(request);
    const { id } = await params;

    const rows = (await sql()`
      DELETE FROM expenses
      WHERE id = ${Number(id)} AND user_id = ${user.id}
      RETURNING id
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Expense not found.");

    await syncUserTotal(user.id);
    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";
import { entityRemaining, syncEntityTotal } from "@/server/services";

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
      categoryId?: number | string | null;
      timeStamp?: string | null;
    };

    const existing = (await sql()`
      SELECT id, name, amount, time_stamp, category_id, entity_id
      FROM entity_expenses WHERE id = ${expenseId} AND entity_id = ${user.entityId}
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

    // Editing up must still fit the entity's remaining budget.
    const { remaining } = await entityRemaining(user.entityId ?? 0);
    const delta = amount - Number(existing[0].amount);
    if (delta > remaining) {
      throw new ApiError(
        409,
        `Amount exceeds the entity's remaining budget ($${remaining}).`,
      );
    }

    const rows = (await sql()`
      UPDATE entity_expenses
      SET name = ${name}, amount = ${amount},
          time_stamp = ${timeStamp}, category_id = ${categoryId}
      WHERE id = ${expenseId}
      RETURNING id, name, amount, time_stamp, category_id, entity_id
    `) as Row[];

    await syncEntityTotal(user.entityId ?? 0);

    const joined = (await sql()`
      SELECT ee.id, ee.name, ee.amount, ee.time_stamp, ee.category_id,
             ee.entity_id, c.cat_name
      FROM entity_expenses ee
      LEFT JOIN categories c ON c.id = ee.category_id
      WHERE ee.id = ${expenseId}
    `) as Row[];

    const row = joined[0] ?? rows[0];
    return NextResponse.json({
      id: row.id,
      name: row.name,
      amount: Number(row.amount),
      timeStamp: row.time_stamp,
      categoryId: row.category_id,
      catName: row.cat_name ?? "",
      entityId: row.entity_id,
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
      DELETE FROM entity_expenses
      WHERE id = ${Number(id)} AND entity_id = ${user.entityId}
      RETURNING id
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Expense not found.");

    await syncEntityTotal(user.entityId ?? 0);
    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

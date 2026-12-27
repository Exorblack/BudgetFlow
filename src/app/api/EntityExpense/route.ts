import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";
import { assertEntityCanSpend, syncEntityTotal } from "@/server/services";

function toDto(row: Row) {
  return {
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    timeStamp: row.time_stamp,
    categoryId: row.category_id,
    catName: row.cat_name ?? "",
    entityId: row.entity_id,
  };
}

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const rows = (await sql()`
      SELECT ee.id, ee.name, ee.amount, ee.time_stamp, ee.category_id,
             ee.entity_id, c.cat_name
      FROM entity_expenses ee
      LEFT JOIN categories c ON c.id = ee.category_id
      WHERE ee.entity_id = ${user.entityId}
      ORDER BY ee.time_stamp DESC, ee.id DESC
    `) as Row[];
    return NextResponse.json(asRows(rows).map(toDto));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireUser(request);
    if (!user.entityId) {
      throw new ApiError(
        404,
        "Your account isn't linked to an entity yet. Create an entity first.",
      );
    }

    const body = (await request.json()) as {
      name?: string;
      amount?: number | string;
      categoryId?: number | string;
      timeStamp?: string | null;
    };

    const name = body.name?.trim() ?? "";
    const amount = Number(body.amount ?? 0);
    const categoryId = Number(body.categoryId);
    if (!name) throw new ApiError(400, "Expense name is required.");
    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      throw new ApiError(400, "A valid category is required.");
    }

    // Entity expenses are charged to the entity's remaining budget.
    await assertEntityCanSpend(user.entityId, amount);

    const rows = (await sql()`
      INSERT INTO entity_expenses (name, amount, time_stamp, category_id, entity_id)
      VALUES (${name}, ${amount}, ${body.timeStamp ?? new Date().toISOString()}, ${categoryId}, ${user.entityId})
      RETURNING id, name, amount, time_stamp, category_id, entity_id
    `) as Row[];

    await syncEntityTotal(user.entityId);

    const joined = (await sql()`
      SELECT ee.id, ee.name, ee.amount, ee.time_stamp, ee.category_id,
             ee.entity_id, c.cat_name
      FROM entity_expenses ee
      LEFT JOIN categories c ON c.id = ee.category_id
      WHERE ee.id = ${rows[0].id}
    `) as Row[];

    return NextResponse.json(toDto(joined[0] ?? rows[0]));
  } catch (err) {
    return handleError(err);
  }
}

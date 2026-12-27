import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";
import { assertUserCanSpend, syncUserTotal } from "@/server/services";

function toDto(row: Row) {
  return {
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    timeStamp: row.time_stamp,
    categoryId: row.category_id,
    userId: row.user_id,
    catName: row.cat_name ?? "",
    userName: row.user_name ?? "",
  };
}

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const isManager = user.roleName.toLowerCase() === "directior";

    // Manager: everyone's expenses in the entity (including own).
    // Employee: only own expenses.
    const rows = isManager
      ? await sql()`
          SELECT e.id, e.name, e.amount, e.time_stamp, e.category_id,
                 e.user_id, c.cat_name, u.user_name
          FROM expenses e
          LEFT JOIN categories c ON c.id = e.category_id
          LEFT JOIN users u ON u.id = e.user_id
          WHERE u.entity_budget_id = ${user.entityId} OR e.user_id = ${user.id}
          ORDER BY e.time_stamp DESC, e.id DESC`
      : await sql()`
          SELECT e.id, e.name, e.amount, e.time_stamp, e.category_id,
                 e.user_id, c.cat_name, u.user_name
          FROM expenses e
          LEFT JOIN categories c ON c.id = e.category_id
          LEFT JOIN users u ON u.id = e.user_id
          WHERE e.user_id = ${user.id}
          ORDER BY e.time_stamp DESC, e.id DESC`;

    return NextResponse.json(asRows(rows).map(toDto));
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = requireUser(request);
    const body = (await request.json()) as {
      name?: string;
      amount?: number | string;
      timeStamp?: string;
      categoryId?: number | string;
    };

    const name = body.name?.trim() ?? "";
    const amount = Number(body.amount ?? 0);
    const categoryId = Number(body.categoryId);
    if (!name) throw new ApiError(400, "Expense name is required.");
    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      throw new ApiError(400, "A valid category is required.");
    }

    // Personal expenses are charged to the caller's own budget only.
    await assertUserCanSpend(user.id, amount);

    const rows = (await sql()`
      INSERT INTO expenses (name, amount, time_stamp, category_id, user_id)
      VALUES (${name}, ${amount}, ${body.timeStamp ?? new Date().toISOString()}, ${categoryId}, ${user.id})
      RETURNING id, name, amount, time_stamp, category_id, user_id
    `) as Row[];

    await syncUserTotal(user.id);

    const joined = (await sql()`
      SELECT e.id, e.name, e.amount, e.time_stamp, e.category_id,
             e.user_id, c.cat_name, u.user_name
      FROM expenses e
      LEFT JOIN categories c ON c.id = e.category_id
      LEFT JOIN users u ON u.id = e.user_id
      WHERE e.id = ${rows[0].id}
    `) as Row[];

    return NextResponse.json(toDto(joined[0] ?? rows[0]));
  } catch (err) {
    return handleError(err);
  }
}

import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";

function toDto(row: Row) {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    type: row.type,
    relatedExpenseId: row.related_expense_id,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const rows = (await sql()`
      SELECT id, title, message, type, related_expense_id, is_read, created_at
      FROM notifications
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC, id DESC
    `) as Row[];
    return NextResponse.json(asRows(rows).map(toDto));
  } catch (err) {
    return handleError(err);
  }
}

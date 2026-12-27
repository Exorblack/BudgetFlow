import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";

export async function GET(request: Request) {
  try {
    const user = requireUser(request);
    const rows = (await sql()`
      SELECT COUNT(*)::int AS unread_count
      FROM notifications
      WHERE user_id = ${user.id} AND is_read = false
    `) as Row[];
    return NextResponse.json({ unreadCount: Number(rows[0].unread_count) });
  } catch (err) {
    return handleError(err);
  }
}

import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = requireUser(request);
    const { id } = await params;

    const rows = (await sql()`
      UPDATE notifications SET is_read = true
      WHERE id = ${Number(id)} AND user_id = ${user.id}
      RETURNING id
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Notification not found.");

    return new NextResponse("Marked as read", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

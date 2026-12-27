import { NextResponse } from "next/server";
import { sql } from "@/server/db";
import { handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";

export async function PATCH(request: Request) {
  try {
    const user = requireUser(request);
    await sql()`
      UPDATE notifications SET is_read = true
      WHERE user_id = ${user.id} AND is_read = false
    `;
    return new NextResponse("All marked as read", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

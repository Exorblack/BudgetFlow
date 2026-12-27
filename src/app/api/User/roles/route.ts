import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { handleError } from "@/server/errors";

export async function GET() {
  try {
    const rows = (await sql()`
      SELECT id, role_name FROM roles ORDER BY id
    `) as Row[];

    return NextResponse.json(
      asRows(rows).map((r: Row) => ({ id: r.id, roleName: r.role_name })),
    );
  } catch (err) {
    return handleError(err);
  }
}

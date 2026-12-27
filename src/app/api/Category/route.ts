import { NextResponse } from "next/server";
import { asRows, type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireUser } from "@/server/guards";

export async function GET(request: Request) {
  try {
    requireUser(request);
    const rows = (await sql()`
      SELECT id, cat_name FROM categories ORDER BY id
    `) as Row[];
    return NextResponse.json(
      asRows(rows).map((r: Row) => ({ id: r.id, catName: r.cat_name })),
    );
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: Request) {
  try {
    requireUser(request);
    const body = (await request.json()) as { catName?: string };
    const catName = body.catName?.trim() ?? "";
    if (!catName) throw new ApiError(400, "Category name is required.");

    const rows = (await sql()`
      INSERT INTO categories (cat_name) VALUES (${catName})
      RETURNING id, cat_name
    `) as Row[];

    return NextResponse.json({ id: rows[0].id, catName: rows[0].cat_name });
  } catch (err) {
    return handleError(err);
  }
}

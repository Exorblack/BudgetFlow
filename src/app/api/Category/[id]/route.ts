import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager, requireUser } from "@/server/guards";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireUser(request);
    const { id } = await params;
    const rows = (await sql()`
      SELECT id, cat_name FROM categories WHERE id = ${Number(id)}
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Category not found.");
    return NextResponse.json({ id: rows[0].id, catName: rows[0].cat_name });
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireManager(request);
    const { id } = await params;
    const body = (await request.json()) as { catName?: string };
    const catName = body.catName?.trim() ?? "";
    if (!catName) throw new ApiError(400, "Category name is required.");

    const rows = (await sql()`
      UPDATE categories SET cat_name = ${catName}
      WHERE id = ${Number(id)}
      RETURNING id, cat_name
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Category not found.");

    return NextResponse.json({ id: rows[0].id, catName: rows[0].cat_name });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    requireManager(request);
    const { id } = await params;
    const rows = (await sql()`
      DELETE FROM categories WHERE id = ${Number(id)} RETURNING id
    `) as Row[];
    if (rows.length === 0) throw new ApiError(404, "Category not found.");
    return new NextResponse("Deleted successfully", { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

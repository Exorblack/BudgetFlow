import { NextResponse } from "next/server";
import { type Row, sql } from "@/server/db";
import { ApiError, handleError } from "@/server/errors";
import { requireManager } from "@/server/guards";
import { entityRemaining } from "@/server/services";

export async function GET(request: Request) {
  try {
    const user = requireManager(request);

    if (!user.entityId) {
      return NextResponse.json({
        entityBudget: 0,
        entityExpenses: 0,
        remainingBudget: 0,
        totalAllocated: 0,
        numberOfEmployees: 0,
        totalPersonalExpenses: 0,
      });
    }

    const { budget, spent, remaining } = await entityRemaining(user.entityId);

    const stats = (await sql()`
      SELECT
        (SELECT COALESCE(SUM(budget_value), 0) FROM budget_persons bp
         JOIN users u ON u.id = bp.user_id
         WHERE u.entity_budget_id = ${user.entityId}) AS total_allocated,
        (SELECT COALESCE(SUM(total_expense), 0) FROM budget_persons bp
         JOIN users u ON u.id = bp.user_id
         WHERE u.entity_budget_id = ${user.entityId}) AS total_personal,
        (SELECT COUNT(*) FROM users
         WHERE entity_budget_id = ${user.entityId} AND role_id = 2) AS employees
    `) as Row[];

    if (stats.length === 0)
      throw new ApiError(404, "Dashboard data not found.");

    return NextResponse.json({
      entityBudget: budget,
      entityExpenses: spent,
      remainingBudget: remaining,
      totalAllocated: Number(stats[0].total_allocated),
      numberOfEmployees: Number(stats[0].employees),
      totalPersonalExpenses: Number(stats[0].total_personal),
    });
  } catch (err) {
    return handleError(err);
  }
}

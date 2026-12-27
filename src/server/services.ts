import { sql } from "./db";
import { ApiError } from "./errors";

export async function entityRemaining(
  entityId: number,
): Promise<{ budget: number; spent: number; remaining: number }> {
  const rows = (await sql()`
    SELECT entity_budget_value, entity_total_expense
    FROM entities WHERE id = ${entityId}
  `) as { entity_budget_value: string; entity_total_expense: string }[];

  if (rows.length === 0) throw new ApiError(404, "Entity not found.");

  const budget = Number(rows[0].entity_budget_value);
  const spent = Number(rows[0].entity_total_expense);
  return { budget, spent, remaining: budget - spent };
}

export async function userBudget(
  userId: number,
): Promise<{ allocated: number; spent: number; remaining: number } | null> {
  const rows = (await sql()`
    SELECT budget_value, total_expense
    FROM budget_persons WHERE user_id = ${userId}
  `) as { budget_value: string; total_expense: string }[];

  if (rows.length === 0) return null;

  const allocated = Number(rows[0].budget_value);
  const spent = Number(rows[0].total_expense);
  return { allocated, spent, remaining: allocated - spent };
}

export async function assertUserCanSpend(
  userId: number,
  amount: number,
): Promise<void> {
  const budget = await userBudget(userId);
  if (!budget) {
    throw new ApiError(
      404,
      "No budget allocated yet. Ask your manager to allocate a budget first.",
    );
  }
  if (amount > budget.remaining) {
    throw new ApiError(
      409,
      `Expense exceeds your remaining budget ($${budget.remaining}).`,
    );
  }
}

export async function assertEntityCanSpend(
  entityId: number,
  amount: number,
): Promise<void> {
  const { remaining } = await entityRemaining(entityId);
  if (amount > remaining) {
    throw new ApiError(
      409,
      `Amount exceeds the entity's remaining budget ($${remaining}).`,
    );
  }
}

export async function assertAllocationFits(
  entityId: number,
  newAmount: number,
  currentAllocated = 0,
): Promise<void> {
  const { remaining } = await entityRemaining(entityId);
  const delta = newAmount - currentAllocated;
  if (delta > remaining) {
    throw new ApiError(
      409,
      `Allocation exceeds the entity's remaining budget ($${remaining}).`,
    );
  }
}

export async function notify(
  userId: number,
  title: string,
  message: string,
  type = 1,
  relatedExpenseId: number | null = null,
): Promise<void> {
  await sql()`
    INSERT INTO notifications (user_id, title, message, type, related_expense_id)
    VALUES (${userId}, ${title}, ${message}, ${type}, ${relatedExpenseId})
  `;
}

export async function syncEntityTotal(entityId: number): Promise<void> {
  await sql()`
    UPDATE entities e
    SET entity_total_expense = COALESCE((
      SELECT SUM(amount) FROM entity_expenses WHERE entity_id = ${entityId}
    ), 0)
    WHERE e.id = ${entityId}
  `;
}

export async function syncUserTotal(userId: number): Promise<void> {
  await sql()`
    UPDATE budget_persons
    SET total_expense = COALESCE((
      SELECT SUM(amount) FROM expenses WHERE user_id = ${userId}
    ), 0)
    WHERE user_id = ${userId}
  `;
}

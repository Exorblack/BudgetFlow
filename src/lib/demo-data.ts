// Demo data for the public demo login. Lives in memory only and
// resets on reload. Returned by apiFetch for demo sessions.

import type {
  BudgetPerson,
  Category,
  Entity,
  EntityExpense,
  Expense,
  ManagerDashboard,
  User,
} from "@/lib/types";

export const DEMO_ENTITY: Entity = {
  id: 1,
  entityName: "Demo Company",
  entityBudgetValue: 60000,
  entityTotalExpense: 5500,
  managerId: 1,
};

export const DEMO_USERS: User[] = [
  { id: 1, userName: "demo" },
  { id: 2, userName: "sara" },
  { id: 3, userName: "mona" },
];

export const DEMO_CATEGORIES: Category[] = [
  { id: 1, catName: "Food" },
  { id: 2, catName: "Travel" },
  { id: 3, catName: "Housing" },
  { id: 4, catName: "Office" },
];

export const DEMO_BUDGET_PEOPLE: BudgetPerson[] = [
  { id: 1, budgetValue: 5000, totalExpnese: 320, totalExpense: 320, userId: 1 },
  { id: 2, budgetValue: 1000, totalExpnese: 30, totalExpense: 30, userId: 2 },
  { id: 3, budgetValue: 800, totalExpnese: 0, totalExpense: 0, userId: 3 },
];

export const DEMO_EXPENSES: Expense[] = [
  {
    id: 1,
    name: "Lunch",
    amount: 20,
    timeStamp: "2026-12-20T12:00:00.000Z",
    categoryId: 1,
    userId: 2,
    userName: "sara",
    catName: "Food",
  },
  {
    id: 2,
    name: "Team lunch",
    amount: 320,
    timeStamp: "2026-12-20T13:00:00.000Z",
    categoryId: 1,
    userId: 1,
    userName: "demo",
    catName: "Food",
  },
];

export const DEMO_ENTITY_EXPENSES: EntityExpense[] = [
  {
    id: 1,
    name: "Monthly rent",
    amount: 5000,
    timeStamp: "2026-12-01T09:00:00.000Z",
    categoryId: 3,
    catName: "Housing",
    entityId: 1,
  },
  {
    id: 2,
    name: "Internet",
    amount: 500,
    timeStamp: "2026-12-05T09:00:00.000Z",
    categoryId: 4,
    catName: "Office",
    entityId: 1,
  },
];

export const DEMO_DASHBOARD: ManagerDashboard = {
  entityBudget: 60000,
  entityExpenses: 5500,
  remainingBudget: 54150,
  totalAllocated: 6800,
  numberOfEmployees: 2,
  totalPersonalExpenses: 350,
};

// --- small helpers ---

type Body = Record<string, unknown>;

function nextId(items: { id: number }[]): number {
  return items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1;
}

function remove<T extends { id: number }>(items: T[], id: number): string {
  const i = items.findIndex((item) => item.id === id);
  if (i >= 0) items.splice(i, 1);
  return "Deleted successfully";
}

function removeByUserId(items: BudgetPerson[], userId: number): string {
  const i = items.findIndex((item) => item.userId === userId);
  if (i >= 0) items.splice(i, 1);
  return "Deleted successfully";
}

function categoryName(categoryId: unknown): string {
  return (
    DEMO_CATEGORIES.find((c) => c.id === Number(categoryId))?.catName ?? ""
  );
}

function patchExpense<T extends Expense | EntityExpense>(
  items: T[],
  id: number,
  body: Body | null,
): T {
  const item = items.find((e) => e.id === id);
  if (item && body) {
    if (typeof body.name === "string") item.name = body.name;
    if (body.amount != null) item.amount = Number(body.amount);
    if (body.timeStamp != null) item.timeStamp = String(body.timeStamp);
    if (body.categoryId != null) item.categoryId = Number(body.categoryId);
    if ("catName" in item) item.catName = categoryName(item.categoryId);
  }
  return item ?? items[0];
}

function makeExpense(body: Body | null): Expense {
  return {
    id: nextId(DEMO_EXPENSES),
    name: String(body?.name ?? "Expense"),
    amount: Number(body?.amount ?? 0),
    timeStamp: String(body?.timeStamp ?? new Date().toISOString()),
    categoryId: Number(body?.categoryId ?? 1),
    userId: 1,
    userName: "demo",
    catName: categoryName(body?.categoryId),
  };
}

function makeEntityExpense(body: Body | null): EntityExpense {
  return {
    id: nextId(DEMO_ENTITY_EXPENSES),
    name: String(body?.name ?? "Expense"),
    amount: Number(body?.amount ?? 0),
    timeStamp: String(body?.timeStamp ?? new Date().toISOString()),
    categoryId: Number(body?.categoryId ?? 1),
    catName: categoryName(body?.categoryId),
    entityId: 1,
  };
}

// --- fake API used only in demo mode ---

export function demoFetch<T>(path: string, init?: RequestInit): T {
  const method = (init?.method ?? "GET").toUpperCase();
  const body: Body | null = init?.body
    ? (JSON.parse(init.body as string) as Body)
    : null;
  const id = Number(path.split("/")[2]);

  if (path === "/Entity" && method === "GET") return [DEMO_ENTITY] as T;
  if (path.startsWith("/Entity/") && method === "PATCH") {
    if (body) {
      if (typeof body.entityName === "string")
        DEMO_ENTITY.entityName = body.entityName;
      if (body.entityBudgetValue != null)
        DEMO_ENTITY.entityBudgetValue = Number(body.entityBudgetValue);
    }
    return DEMO_ENTITY as T;
  }
  if (path.startsWith("/Entity/") && method === "DELETE")
    return "Deleted successfully" as T;

  if (path === "/User" && method === "GET") return DEMO_USERS as T;
  if (path === "/User" && method === "POST") {
    const user: User = {
      id: nextId(DEMO_USERS),
      userName: String(body?.userName ?? "user"),
    };
    DEMO_USERS.push(user);
    return user as T;
  }
  if (path.startsWith("/User/") && method === "PATCH") {
    const user = DEMO_USERS.find((u) => u.id === id);
    if (user && typeof body?.userName === "string")
      user.userName = body.userName;
    return (user ?? DEMO_USERS[0]) as T;
  }
  if (path.startsWith("/User/") && method === "DELETE")
    return remove(DEMO_USERS, id) as T;
  if (path === "/User/roles") {
    return [
      { id: 1, roleName: "Directior" },
      { id: 2, roleName: "User" },
    ] as T;
  }

  if (path === "/Dashboard") return DEMO_DASHBOARD as T;

  if (path === "/BudgetPerson" && method === "GET")
    return DEMO_BUDGET_PEOPLE as T;
  if (path === "/BudgetPerson" && method === "POST") {
    const person: BudgetPerson = {
      id: nextId(DEMO_BUDGET_PEOPLE.map((p) => ({ id: p.id ?? 0 }))),
      budgetValue: Number(body?.budgetValue ?? 0),
      totalExpnese: 0,
      totalExpense: 0,
      userId: Number(body?.userId ?? 0),
    };
    DEMO_BUDGET_PEOPLE.push(person);
    return person as T;
  }
  if (path.startsWith("/BudgetPerson/") && method === "PATCH") {
    const person = DEMO_BUDGET_PEOPLE.find((p) => p.userId === id);
    if (person && body?.budgetValue != null)
      person.budgetValue = Number(body.budgetValue);
    return (person ?? DEMO_BUDGET_PEOPLE[0]) as T;
  }
  if (path.startsWith("/BudgetPerson/") && method === "DELETE")
    return removeByUserId(DEMO_BUDGET_PEOPLE, id) as T;

  if (path === "/Category" && method === "GET") return DEMO_CATEGORIES as T;
  if (path === "/Category" && method === "POST") {
    const cat: Category = {
      id: nextId(DEMO_CATEGORIES),
      catName: String(body?.catName ?? "Category"),
    };
    DEMO_CATEGORIES.push(cat);
    return cat as T;
  }

  if (path === "/Expense" && method === "GET") return DEMO_EXPENSES as T;
  if (path === "/Expense" && method === "POST") {
    const expense = makeExpense(body);
    DEMO_EXPENSES.unshift(expense);
    return expense as T;
  }
  if (path.startsWith("/Expense/") && method === "PATCH")
    return patchExpense(DEMO_EXPENSES, id, body) as T;
  if (path.startsWith("/Expense/") && method === "DELETE")
    return remove(DEMO_EXPENSES, id) as T;

  if (path === "/EntityExpense" && method === "GET")
    return DEMO_ENTITY_EXPENSES as T;
  if (path === "/EntityExpense" && method === "POST") {
    const expense = makeEntityExpense(body);
    DEMO_ENTITY_EXPENSES.unshift(expense);
    return expense as T;
  }
  if (path.startsWith("/EntityExpense/") && method === "PATCH")
    return patchExpense(DEMO_ENTITY_EXPENSES, id, body) as T;
  if (path.startsWith("/EntityExpense/") && method === "DELETE")
    return remove(DEMO_ENTITY_EXPENSES, id) as T;

  if (path === "/Notification") return [] as T;
  if (path === "/Notification/unread-count") return { unreadCount: 0 } as T;
  if (path.startsWith("/Notification/")) return "ok" as T;

  return null as T;
}

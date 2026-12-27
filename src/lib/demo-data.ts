// Fake seed data for the public demo login (browser-only).
// Returned by apiFetch when the session token is "demo-token".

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

// In-memory fake API for demo mode. Mutations patch the arrays above
// so the UI feels alive during the session (resets on reload).
export function demoFetch<T>(path: string, init?: RequestInit): T {
  const method = (init?.method ?? "GET").toUpperCase();
  const body = init?.body
    ? (JSON.parse(init.body as string) as Record<string, unknown>)
    : null;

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
    const id = Math.max(...DEMO_USERS.map((u) => u.id)) + 1;
    const user: User = { id, userName: String(body?.userName ?? "user") };
    DEMO_USERS.push(user);
    return user as T;
  }
  if (path.startsWith("/User/") && method === "PATCH") {
    const id = Number(path.split("/")[2]);
    const user = DEMO_USERS.find((u) => u.id === id);
    if (user && body && typeof body.userName === "string")
      user.userName = body.userName;
    return (user ?? DEMO_USERS[0]) as T;
  }
  if (path.startsWith("/User/") && method === "DELETE") {
    const id = Number(path.split("/")[2]);
    const i = DEMO_USERS.findIndex((u) => u.id === id);
    if (i >= 0) DEMO_USERS.splice(i, 1);
    return "Deleted successfully" as T;
  }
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
    const userId = Number(body?.userId ?? 0);
    const person: BudgetPerson = {
      id: Math.max(...DEMO_BUDGET_PEOPLE.map((p) => p.id ?? 0)) + 1,
      budgetValue: Number(body?.budgetValue ?? 0),
      totalExpnese: 0,
      totalExpense: 0,
      userId,
    };
    DEMO_BUDGET_PEOPLE.push(person);
    return person as T;
  }
  if (path.startsWith("/BudgetPerson/") && method === "PATCH") {
    const userId = Number(path.split("/")[2]);
    const person = DEMO_BUDGET_PEOPLE.find((p) => p.userId === userId);
    if (person && body?.budgetValue != null)
      person.budgetValue = Number(body.budgetValue);
    return (person ?? DEMO_BUDGET_PEOPLE[0]) as T;
  }
  if (path.startsWith("/BudgetPerson/") && method === "DELETE") {
    const userId = Number(path.split("/")[2]);
    const i = DEMO_BUDGET_PEOPLE.findIndex((p) => p.userId === userId);
    if (i >= 0) DEMO_BUDGET_PEOPLE.splice(i, 1);
    return "Deleted successfully" as T;
  }

  if (path === "/Category" && method === "GET") return DEMO_CATEGORIES as T;
  if (path === "/Category" && method === "POST") {
    const cat: Category = {
      id: Math.max(...DEMO_CATEGORIES.map((c) => c.id)) + 1,
      catName: String(body?.catName ?? "Category"),
    };
    DEMO_CATEGORIES.push(cat);
    return cat as T;
  }

  if (path === "/Expense" && method === "GET") return DEMO_EXPENSES as T;
  if (path === "/Expense" && method === "POST") {
    const expense: Expense = {
      id: Math.max(...DEMO_EXPENSES.map((e) => e.id)) + 1,
      name: String(body?.name ?? "Expense"),
      amount: Number(body?.amount ?? 0),
      timeStamp: String(body?.timeStamp ?? new Date().toISOString()),
      categoryId: Number(body?.categoryId ?? 1),
      userId: 1,
      userName: "demo",
      catName:
        DEMO_CATEGORIES.find((c) => c.id === Number(body?.categoryId))
          ?.catName ?? "",
    };
    DEMO_EXPENSES.unshift(expense);
    return expense as T;
  }
  if (path.startsWith("/Expense/") && method === "PATCH") {
    const id = Number(path.split("/")[2]);
    const expense = DEMO_EXPENSES.find((e) => e.id === id);
    if (expense && body) {
      if (typeof body.name === "string") expense.name = body.name;
      if (body.amount != null) expense.amount = Number(body.amount);
      if (body.timeStamp != null) expense.timeStamp = String(body.timeStamp);
      if (body.categoryId != null) expense.categoryId = Number(body.categoryId);
    }
    return (expense ?? DEMO_EXPENSES[0]) as T;
  }
  if (path.startsWith("/Expense/") && method === "DELETE") {
    const id = Number(path.split("/")[2]);
    const i = DEMO_EXPENSES.findIndex((e) => e.id === id);
    if (i >= 0) DEMO_EXPENSES.splice(i, 1);
    return "Deleted successfully" as T;
  }

  if (path === "/EntityExpense" && method === "GET")
    return DEMO_ENTITY_EXPENSES as T;
  if (path === "/EntityExpense" && method === "POST") {
    const expense: EntityExpense = {
      id: Math.max(...DEMO_ENTITY_EXPENSES.map((e) => e.id)) + 1,
      name: String(body?.name ?? "Expense"),
      amount: Number(body?.amount ?? 0),
      timeStamp: String(body?.timeStamp ?? new Date().toISOString()),
      categoryId: Number(body?.categoryId ?? 1),
      catName:
        DEMO_CATEGORIES.find((c) => c.id === Number(body?.categoryId))
          ?.catName ?? "",
      entityId: 1,
    };
    DEMO_ENTITY_EXPENSES.unshift(expense);
    return expense as T;
  }
  if (path.startsWith("/EntityExpense/") && method === "PATCH") {
    const id = Number(path.split("/")[2]);
    const expense = DEMO_ENTITY_EXPENSES.find((e) => e.id === id);
    if (expense && body) {
      if (typeof body.name === "string") expense.name = body.name;
      if (body.amount != null) expense.amount = Number(body.amount);
      if (body.timeStamp != null) expense.timeStamp = String(body.timeStamp);
      if (body.categoryId != null) expense.categoryId = Number(body.categoryId);
    }
    return (expense ?? DEMO_ENTITY_EXPENSES[0]) as T;
  }
  if (path.startsWith("/EntityExpense/") && method === "DELETE") {
    const id = Number(path.split("/")[2]);
    const i = DEMO_ENTITY_EXPENSES.findIndex((e) => e.id === id);
    if (i >= 0) DEMO_ENTITY_EXPENSES.splice(i, 1);
    return "Deleted successfully" as T;
  }

  if (path === "/Notification") return [] as T;
  if (path === "/Notification/unread-count") return { unreadCount: 0 } as T;
  if (path.startsWith("/Notification/")) return "ok" as T;

  return null as T;
}

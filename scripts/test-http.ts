// biome-ignore-all lint/suspicious/noExplicitAny: test script
const BASE = process.env.TEST_BASE ?? "http://127.0.0.1:3000";

let failed = 0;
function check(label: string, cond: boolean, extra = "") {
  console.log(`${cond ? "PASS" : "FAIL"} ${label} ${extra}`);
  if (!cond) failed++;
}

async function req(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, init);
  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body: body as any };
}

function withToken(token: string, body?: unknown, method = "GET"): RequestInit {
  return {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  };
}

// Login wrong + right
const bad = await req("/api/Auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userName: "director", password: "wrong" }),
});
check("login wrong -> 401", bad.status === 401, `(${bad.status})`);

const ok = await req("/api/Auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userName: "director", password: "director123" }),
});
check(
  "login ok -> token",
  ok.status === 200 && typeof ok.body.token === "string",
  `(${ok.status})`,
);
const token: string = ok.body.token;

// Entity + roles + categories
const entities = await req("/api/Entity", withToken(token));
check(
  "GET /Entity",
  entities.status === 200 && entities.body[0]?.entityName === "My Company",
  `(${entities.status})`,
);
const roles = await req("/api/User/roles", withToken(token));
check(
  "GET /User/roles",
  roles.status === 200 && roles.body.length === 2,
  `(${roles.status}) ${JSON.stringify(roles.body)}`,
);
const cats = await req("/api/Category", withToken(token));
check(
  "GET /Category",
  cats.status === 200 && cats.body.length >= 1,
  `(${cats.status})`,
);

// Create employee + allocate + over-allocation blocks
const userRes = await req(
  "/api/User",
  withToken(token, { userName: "sara", password: "sara12345" }, "POST"),
);
const sara = userRes.body;
check(
  "POST /User sara",
  userRes.status === 201 && sara.id > 0,
  `(${userRes.status})`,
);

const alloc = await req(
  "/api/BudgetPerson",
  withToken(token, { budgetValue: 500, userId: sara.id }, "POST"),
);
check(
  "allocate 500",
  alloc.status === 200,
  `(${alloc.status}) ${JSON.stringify(alloc.body).slice(0, 120)}`,
);
const overAlloc = await req(
  "/api/BudgetPerson",
  withToken(token, { budgetValue: 999999, userId: token && sara.id }, "POST"),
);
check(
  "duplicate allocate -> 409",
  overAlloc.status === 409,
  `(${overAlloc.status})`,
);

// Employee login + expense within budget + over budget
const saraLogin = await req("/api/Auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userName: "sara", password: "sara12345" }),
});
const saraToken: string = saraLogin.body.token;

const expOk = await req(
  "/api/Expense",
  withToken(
    saraToken,
    {
      name: "lunch",
      amount: 20,
      timeStamp: new Date().toISOString(),
      categoryId: 1,
    },
    "POST",
  ),
);
check(
  "employee expense 20 ok",
  expOk.status === 200,
  `(${expOk.status}) ${JSON.stringify(expOk.body).slice(0, 120)}`,
);
const expOver = await req(
  "/api/Expense",
  withToken(
    saraToken,
    {
      name: "big",
      amount: 9999,
      timeStamp: new Date().toISOString(),
      categoryId: 1,
    },
    "POST",
  ),
);
check(
  "employee expense 9999 -> 409",
  expOver.status === 409,
  `(${expOver.status})`,
);

// Dashboard totals (director sees employee personal spend)
const dash = await req("/api/Dashboard", withToken(token));
check(
  "GET /Dashboard totals",
  dash.status === 200 &&
    dash.body.entityBudget === 60000 &&
    dash.body.totalPersonalExpenses === 20,
  JSON.stringify(dash.body),
);

// Entity expense
const ee = await req(
  "/api/EntityExpense",
  withToken(
    token,
    {
      name: "rent",
      amount: 1000,
      categoryId: 1,
      timeStamp: new Date().toISOString(),
    },
    "POST",
  ),
);
check("POST /EntityExpense rent", ee.status === 200, `(${ee.status})`);

// Notifications: employee got allocation notice
const notifs = await req("/api/Notification", withToken(saraToken));
check(
  "employee notifications",
  notifs.status === 200 &&
    Array.isArray(notifs.body) &&
    notifs.body.length >= 1,
  `count=${notifs.body?.length}`,
);
const count = await req("/api/Notification/unread-count", withToken(saraToken));
check(
  "unread-count >= 1",
  count.status === 200 && count.body.unreadCount >= 1,
  JSON.stringify(count.body),
);
if (notifs.body?.[0]?.id) {
  const read = await req(
    `/api/Notification/${notifs.body[0].id}/read`,
    withToken(saraToken, undefined, "PATCH"),
  );
  check("mark one read", read.status === 200, `(${read.status})`);
}

// Update allocation -> new notification
const patchAlloc = await req(
  `/api/BudgetPerson/${sara.id}`,
  withToken(token, { budgetValue: 700 }, "PATCH"),
);
check(
  "PATCH allocation 700",
  patchAlloc.status === 200,
  `(${patchAlloc.status})`,
);
const notifs2 = await req("/api/Notification", withToken(saraToken));
check(
  "employee notified of update",
  Array.isArray(notifs2.body) &&
    notifs2.body.some((n: Record<string, unknown> & { message: string }) =>
      n.message.includes("700"),
    ),
);

// Expense CRUD round-trip (employee edits + deletes own)
const myExpenses = await req("/api/Expense", withToken(saraToken));
const lunch = myExpenses.body?.find(
  (e: Record<string, unknown> & { name: string; id: number }) =>
    e.name === "lunch",
);
check(
  "employee sees own expense",
  !!lunch,
  JSON.stringify(myExpenses.body).slice(0, 150),
);
if (lunch) {
  const del = await req(
    `/api/Expense/${lunch.id}`,
    withToken(saraToken, undefined, "DELETE"),
  );
  check("DELETE own expense", del.status === 200, `(${del.status})`);
}

console.log(failed === 0 ? "\nALL PASS" : `\n${failed} FAILURES`);
process.exit(failed === 0 ? 0 : 1);

export {};

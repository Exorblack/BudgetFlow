-- BudgetFlow schema. Run via: bun run db:migrate

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  role_name TEXT NOT NULL UNIQUE
);

INSERT INTO roles (id, role_name) VALUES (1, 'Directior'), (2, 'User')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS entities (
  id SERIAL PRIMARY KEY,
  entity_name TEXT NOT NULL,
  entity_budget_value NUMERIC(18,2) NOT NULL DEFAULT 0,
  entity_total_expense NUMERIC(18,2) NOT NULL DEFAULT 0,
  manager_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  user_name TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  entity_budget_id INTEGER REFERENCES entities(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS budget_persons (
  id SERIAL PRIMARY KEY,
  budget_value NUMERIC(18,2) NOT NULL DEFAULT 0,
  total_expense NUMERIC(18,2) NOT NULL DEFAULT 0,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  cat_name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  time_stamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS entity_expenses (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  amount NUMERIC(18,2) NOT NULL DEFAULT 0,
  time_stamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type INTEGER NOT NULL DEFAULT 1,
  related_expense_id INTEGER,
  is_read BOOLEAN NOT NULL DEFAULT false,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

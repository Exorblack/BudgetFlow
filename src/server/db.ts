import { neon } from "@neondatabase/serverless";

export type Row = Record<string, unknown>;

// Typed row helper: sql()... returns Row[] without `any` casts.
export function asRows(result: unknown): Row[] {
  return result as Row[];
}

type SqlFn = ReturnType<typeof neon> & {
  query: (text: string, params?: unknown[]) => Promise<Row[]>;
};

let client: SqlFn | null = null;
let override: SqlFn | null = null;

// Test hook: inject a fake driver (see scripts/test-api.ts).
export function __setSqlForTests(fn: SqlFn) {
  override = fn;
}

function isNeonUrl(url: string): boolean {
  return url.includes(".neon.tech") || url.includes("neon.");
}

export function sql(): SqlFn {
  if (override) return override;
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");

    if (isNeonUrl(url)) {
      // neon() also exposes .query(text, params) for raw SQL (migrate).
      client = neon(url) as unknown as SqlFn;
    } else {
      // Local / standard Postgres (dev + tests): adapt pg to the
      // same tagged-template interface the routes use.
      client = pgAdapter(url) as unknown as SqlFn;
    }
  }
  return client as SqlFn;
}

// Minimal adapter so route code using sql`...` works with `pg` too.
function pgAdapter(connectionString: string) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pool } = require("pg") as typeof import("pg");
  const pool = new Pool({ connectionString });

  const tagged = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => {
    let text = strings.join("$");
    let i = 0;
    text = text
      .replace(/\$ /g, () => `$${++i} `)
      .replace(/\$\$/g, () => `$${++i}`);
    // strings.join("$") already left placeholders like $1 once spaces trimmed;
    // rebuild correctly:
    text = "";
    values.forEach((_, idx) => {
      text += `${strings[idx]}$${idx + 1}`;
    });
    text += strings[strings.length - 1];
    const res = await pool.query(text, values as unknown[]);
    return res.rows;
  };

  (tagged as unknown as { query: unknown }).query = async (
    text: string,
    params: unknown[] = [],
  ) => {
    const res = await pool.query(text, params as unknown[]);
    return res.rows;
  };

  return tagged;
}

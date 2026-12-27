import { readFileSync } from "node:fs";
import { sql } from "../src/server/db";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

  const schema = readFileSync(
    new URL("../src/server/schema.sql", import.meta.url),
    "utf8",
  );

  for (const statement of schema.split(";")) {
    const lines = statement
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"));
    const clean = lines.join("\n").trim();
    if (!clean) continue;
    await sql().query(clean);
  }

  // FK added after both tables exist (idempotent).
  try {
    await sql().query(
      "ALTER TABLE entities ADD CONSTRAINT entities_manager_id_fk FOREIGN KEY (manager_id) REFERENCES users(id)",
    );
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== "42710" && code !== "42P06") throw err;
  }

  console.log("Migration done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

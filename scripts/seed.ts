import bcrypt from "bcryptjs";
import { asRows, sql } from "../src/server/db";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

  const password = process.env.SEED_PASSWORD ?? "director123";
  const hash = await bcrypt.hash(password, 10);

  const existing = asRows(
    await sql()`SELECT id FROM users WHERE user_name = 'director'`,
  );
  if (existing.length > 0) {
    console.log("Director already exists, nothing seeded.");
    return;
  }

  const directors = asRows(
    await sql()`
    INSERT INTO users (user_name, password_hash, role_id, entity_budget_id)
    VALUES ('director', ${hash}, 1, NULL)
    RETURNING id
  `,
  );
  const directorId = directors[0].id as number;

  const entities = asRows(
    await sql()`
    INSERT INTO entities (entity_name, entity_budget_value, manager_id)
    VALUES ('My Company', 60000, ${directorId})
    RETURNING id
  `,
  );
  const entityId = entities[0].id as number;

  await sql()`UPDATE users SET entity_budget_id = ${entityId} WHERE id = ${directorId}`;

  const categories = asRows(
    await sql()`
    INSERT INTO categories (cat_name) VALUES ('General') RETURNING id
  `,
  );

  console.log("Seeded:");
  console.log(`  Director: director / ${password} (id ${directorId})`);
  console.log(`  Entity: My Company ($60000) (id ${entityId})`);
  console.log(`  Category: General (id ${categories[0].id})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

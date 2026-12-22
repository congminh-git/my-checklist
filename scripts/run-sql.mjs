// Runs one SQL file against DATABASE_URL: node scripts/run-sql.mjs <file.sql>
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config();

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/run-sql.mjs <file.sql>");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const text = await readFile(file, "utf8");
// Neon HTTP runs one statement per call, so split on statement boundaries.
const statements = text
  .split(/;\s*(?:\r?\n|$)/)
  .map((statement) => statement.replace(/^\s*(--[^\n]*\n\s*)*/, "").trim())
  .filter(Boolean);

for (const statement of statements) {
  await sql.query(statement);
  console.log("ok:", statement.split("\n")[0]);
}

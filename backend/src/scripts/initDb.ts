import { pool } from "../db";
import { ensureDb } from "../ensureDb";

async function main() {
  await ensureDb(process.argv.includes("--seed"));
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

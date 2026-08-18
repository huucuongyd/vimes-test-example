import fs from "fs";
import path from "path";
import { pool } from "./db";

async function runFile(file: string) {
  const sql = fs.readFileSync(file, "utf8");
  await pool.query(sql);
  console.log("OK", path.basename(file));
}

export async function ensureDb(seed = true) {
  const dbDir = path.join(__dirname, "..", "db");
  await runFile(path.join(dbDir, "schema.sql"));
  if (seed) {
    await runFile(path.join(dbDir, "seed.sql"));
  }
}

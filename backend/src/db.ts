import path from "path";
import { Pool, types } from "pg";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "..", ".env") });

types.setTypeParser(types.builtins.DATE, (value: string) => value);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

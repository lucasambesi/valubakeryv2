import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL no está seteada");

// Driver dual: Neon HTTP en prod (Vercel), postgres-js en local/CI.
const isNeon = /\.neon\.tech/.test(url);

export const db = isNeon
  ? drizzleNeon(neon(url), { schema, casing: "snake_case" })
  : drizzlePg(postgres(url, { max: 5, prepare: false }), {
      schema,
      casing: "snake_case",
    });

export { schema };

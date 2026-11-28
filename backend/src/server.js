import "dotenv/config";
import app from "./app.js";
import { closeDatabase, checkDatabaseConnection } from "./config/database.js";
import { isSupabaseAuthConfigured } from "./config/supabase.js";

const port = Number(process.env.PORT || 5000);
let server;

async function start() {
  const hasSupabaseUrl = Boolean(process.env.SUPABASE_URL?.trim());
  const hasSupabaseKey = Boolean(
    process.env.SUPABASE_ANON_KEY?.trim()
    || process.env.SUPABASE_PUBLISHABLE_KEY?.trim()
  );
  if (hasSupabaseUrl !== hasSupabaseKey) {
    throw new Error("Set both SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_PUBLISHABLE_KEY), or leave both empty.");
  }
  if (!isSupabaseAuthConfigured && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
    throw new Error("Set JWT_SECRET to a random value of at least 32 characters.");
  }

  await checkDatabaseConnection();

  server = app.listen(port, () => {
    console.log(`Bookwell API listening on http://localhost:${port}`);
  });
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down Bookwell API...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await closeDatabase();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start().catch((error) => {
  console.error("Could not start Bookwell API:", error);
  process.exit(1);
});

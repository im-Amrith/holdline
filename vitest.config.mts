import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, ".") } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Tests never touch data/db.json and never call Groq.
    env: { HOLDLINE_MEMORY: "1", GROQ_API_KEY: "" },
  },
});

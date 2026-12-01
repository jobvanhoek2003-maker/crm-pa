import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: database-URL en migratie-config staan hier, niet meer in schema.prisma.
export default defineConfig({
  schema: "./prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
  migrations: {
    seed: "tsx ./prisma/seed.ts",
  },
});

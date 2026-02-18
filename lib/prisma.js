import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

const createPrismaClient = () => {
  return new PrismaClient({
    log: ["warn", "error"],
    // Potential Future Optimization: 
    // datasources: { db: { url: process.env.DATABASE_URL } }
  });
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

// "Separate" clients for architectural clarity
// In the future, this can be split into true Read Replica vs Write Primary
export const readDb = db;
export const writeDb = db;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

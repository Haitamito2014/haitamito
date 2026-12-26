import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "./env";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function client(): PrismaClient {
  globalForDb.db ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });
  return globalForDb.db;
}

/** Client créé au premier appel, pour que le build se passe de base de données. */
export const db = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const c = client();
    const value = Reflect.get(c, prop);
    return typeof value === "function" ? value.bind(c) : value;
  },
});

export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

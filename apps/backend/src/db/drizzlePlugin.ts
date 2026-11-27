import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import fp from "fastify-plugin";
import type { FastifyInstance } from "fastify";
import { relations } from "./relations.ts";
import { sslFromUrl } from "./sslConfig";

export type DB = NodePgDatabase<typeof relations>;

function drizzlePlugin(fastify: FastifyInstance, _options: object, done: (err?: Error) => void) {
  if (!fastify.drizzle) {
    const connectionString = process.env.DATABASE_URL!;
    const pool = new Pool({
      connectionString,
      ssl: sslFromUrl(connectionString),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });
    pool.on("error", (err) => {
      fastify.log.error(
        { err: { message: err.message, code: (err as { code?: string }).code } },
        "Idle pg client error",
      );
    });

    const db = drizzle({ client: pool, relations });
    fastify.decorate("drizzle", db);
    fastify.addHook("onClose", (fastify, done) => {
      pool
        .end()
        .then(() => done())
        .catch(done);
    });
  }
  done();
}

export default fp(drizzlePlugin, { name: "fastify-drizzle" });

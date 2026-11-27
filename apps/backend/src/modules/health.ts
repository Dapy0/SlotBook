import { sql } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";

export const healthRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get("/health", { logLevel: "warn", config: { rateLimit: false } }, async () => {
    return { status: "ok", uptime: Math.round(process.uptime()) };
  });

  fastify.get(
    "/health/db",
    { logLevel: "warn", config: { rateLimit: false } },
    async (request, reply) => {
      try {
        await request.server.drizzle.execute(sql`select 1`);
        return { status: "ok" };
      } catch (err) {
        request.log.error({ err }, "health: db unreachable");
        return reply.status(503).send({ status: "db_unreachable" });
      }
    },
  );
};

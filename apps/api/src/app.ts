import cors from "@fastify/cors";
import Fastify from "fastify";
import { healthResponseSchema, type HealthResponse } from "@truth-search/shared";

export function buildApp() {
  const app = Fastify({
    logger: true
  });

  app.register(cors, {
    origin: true
  });

  app.get("/health", async (): Promise<HealthResponse> => {
    const response = {
      status: "ok",
      service: "truth-search-api",
      timestamp: new Date().toISOString()
    };

    return healthResponseSchema.parse(response);
  });

  return app;
}

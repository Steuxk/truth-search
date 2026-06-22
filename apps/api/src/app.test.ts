import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { buildApp } from "./app.js";

describe("buildApp", () => {
  afterEach(() => {
    delete process.env.DATABASE_URL;
  });

  it("reports health without hiding database connection problems", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: "/health"
    });

    await app.close();

    assert.equal(response.statusCode, 200);
    const body = response.json();
    assert.equal(body.status, "ok");
    assert.equal(body.service, "truth-search-api");
    assert.equal(body.database.status, "error");
    assert.match(body.database.message, /DATABASE_URL is not set/);
  });

  it("validates search requests before touching the database", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: "/search"
    });

    await app.close();

    assert.equal(response.statusCode, 400);
    assert.equal(response.json().message, "Request validation failed");
  });

  it("does not register the removed database debug endpoints", async () => {
    const app = buildApp();

    const overview = await app.inject({
      method: "GET",
      url: "/admin/database"
    });
    const table = await app.inject({
      method: "GET",
      url: "/admin/database/documents"
    });

    await app.close();

    assert.equal(overview.statusCode, 404);
    assert.equal(table.statusCode, 404);
  });
});

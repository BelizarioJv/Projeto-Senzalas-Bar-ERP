import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  configureServer,
  requestSecurityMiddleware,
} from "@/infrastructure/server.config.js";

const app = express();
configureServer(app);
app.use(requestSecurityMiddleware);
app.post("/mutate", (_req, res) => {
  res.sendStatus(204);
});

describe("request security middleware", () => {
  it("rejects requests from origins outside the allowlist", async () => {
    const response = await request(app)
      .post("/mutate")
      .set("Origin", "https://attacker.example")
      .send({});

    expect(response.status).toBe(403);
  });

  it("requires a matching CSRF cookie and header for cookie-authenticated mutations", async () => {
    const response = await request(app)
      .post("/mutate")
      .set("Origin", "http://localhost:3000")
      .set("Cookie", "erp_session=session; csrf_token=expected")
      .set("X-CSRF-Token", "incorrect")
      .send({});

    expect(response.status).toBe(403);
  });

  it("allows cookie-authenticated mutations with a matching CSRF token", async () => {
    const response = await request(app)
      .post("/mutate")
      .set("Origin", "http://localhost:3000")
      .set("Cookie", "erp_session=session; csrf_token=expected")
      .set("X-CSRF-Token", "expected")
      .send({});

    expect(response.status).toBe(204);
  });
});

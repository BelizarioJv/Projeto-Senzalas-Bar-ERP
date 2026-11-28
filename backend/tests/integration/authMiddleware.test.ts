import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { authMiddleware } from "@/middlewares/authMiddleware.js";

const app = express();
app.use(authMiddleware);
app.get("/private", (req, res) => {
  res.json({ userId: req.user });
});

describe("session authentication", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-only-jwt-secret-with-32-characters";
  });

  it("authenticates requests with the HttpOnly session cookie", async () => {
    const token = jwt.sign(
      { id: 12 },
      "test-only-jwt-secret-with-32-characters",
    );

    const response = await request(app)
      .get("/private")
      .set("Cookie", `erp_session=${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: 12 });
  });
});

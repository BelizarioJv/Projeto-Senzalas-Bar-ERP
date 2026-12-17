import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "@/middlewares/errorMiddleware.js";
import { loginRateLimiter } from "@/infrastructure/server.config.js";
import { loginRouter } from "@/routes/loginRoutes.js";
import { prisma } from "@/database/prisma.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

const app = express();
app.use(express.json());
app.use("/login", loginRateLimiter, loginRouter);
app.use(errorHandler);

const findUser = vi.mocked(prisma.user.findUnique);
const password = "test-password";
const userId = 7;
const jwtSecret = "test-only-jwt-secret";

//Teste de integração para a rota de login
describe("POST /login", () => {
  beforeEach(async () => {
    process.env.NODE_ENV = "test";
    delete process.env.COOKIE_DOMAIN;
    process.env.JWT_SECRET = jwtSecret;
    findUser.mockReset();
    findUser.mockResolvedValue({
      id: userId,
      name: "Test User",
      user: "testuser",
      password: await bcrypt.hash(password, 4),
      createdAt: new Date(),
    });
  });

  it("sets an HttpOnly session cookie and a separate CSRF cookie", async () => {
    const response = await request(app)
      .post("/login")
      .send({ user: " TestUser ", password });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ authenticated: true });
    expect(response.body.token).toBeUndefined();
    const setCookies = response.headers["set-cookie"];
    const cookies = Array.isArray(setCookies) ? setCookies : [setCookies];
    expect(cookies).toEqual(
      expect.arrayContaining([
        expect.stringContaining("erp_session="),
        expect.stringContaining("csrf_token="),
        expect.stringContaining("HttpOnly"),
      ]),
    );
    const sessionCookie = cookies.find((cookie: string) =>
      cookie.startsWith("erp_session="),
    );
    expect(sessionCookie).toContain("HttpOnly");
    const sessionToken = sessionCookie
      ?.split(";")[0]
      .slice("erp_session=".length);
    expect(() => jwt.verify(sessionToken ?? "", jwtSecret)).not.toThrow();
    expect(findUser).toHaveBeenCalledWith({
      where: { user: "testuser" },
    });
  });

  it("uses secure production cookie attributes and the shared CSRF domain", async () => {
    process.env.NODE_ENV = "production";
    process.env.COOKIE_DOMAIN = ".example.test";

    const response = await request(app)
      .post("/login")
      .send({ user: "testuser", password });

    const cookies = response.headers["set-cookie"];
    const setCookies = Array.isArray(cookies) ? cookies : [cookies];
    const sessionCookie = setCookies.find((cookie: string) =>
      cookie.startsWith("erp_session="),
    );
    const csrfCookie = setCookies.find((cookie: string) =>
      cookie.startsWith("csrf_token="),
    );

    expect(response.status).toBe(200);
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).toContain("Secure");
    expect(sessionCookie).toContain("SameSite=None");
    expect(csrfCookie).toContain("Domain=.example.test");
    expect(csrfCookie).not.toContain("HttpOnly");
  });

  it("uses localhost-compatible cookie attributes outside production", async () => {
    process.env.NODE_ENV = "development";
    process.env.COOKIE_DOMAIN = ".example.test";

    const response = await request(app)
      .post("/login")
      .send({ user: "testuser", password });

    const cookies = response.headers["set-cookie"];
    const setCookies = Array.isArray(cookies) ? cookies : [cookies];
    const sessionCookie = setCookies.find((cookie: string) =>
      cookie.startsWith("erp_session="),
    );
    const csrfCookie = setCookies.find((cookie: string) =>
      cookie.startsWith("csrf_token="),
    );

    expect(response.status).toBe(200);
    expect(sessionCookie).not.toContain("Secure");
    expect(sessionCookie).toContain("SameSite=Lax");
    expect(csrfCookie).not.toContain("Domain=");
    expect(csrfCookie).not.toContain("Secure");
  });

  it("rejects an incorrect password", async () => {
    const response = await request(app)
      .post("/login")
      .send({ user: "testuser", password: "wrong-password" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: "Usuário ou senha inválidos." });
  });

  it("rejects an invalid request body", async () => {
    const response = await request(app)
      .post("/login")
      .send({ user: 123, password });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Falha na validação dos dados enviados.",
    );
    expect(findUser).not.toHaveBeenCalled();
  });
});

import cors from "cors";
import { timingSafeEqual } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import express, { type Express } from "express";
import helmet from "helmet";

export const allowedOrigins = (
  process.env.CORS_ORIGINS ?? "http://localhost:3000,http://localhost:3001"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: "Muitas tentativas de login. Tente novamente mais tarde." },
});

export function assertProductionConfiguration(): void {
  if (process.env.NODE_ENV !== "production") return;

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters in production.");
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be configured in production.");
  }

  if (!process.env.CORS_ORIGINS || allowedOrigins.length === 0) {
    throw new Error("CORS_ORIGINS must contain trusted production origins.");
  }

  if (
    allowedOrigins.some(
      (origin) => {
        try {
          const parsed = new URL(origin);
          return parsed.protocol !== "https:" || parsed.origin !== origin;
        } catch {
          return true;
        }
      },
    )
  ) {
    throw new Error("Production CORS_ORIGINS must use HTTPS public origins.");
  }

  if (!process.env.COOKIE_DOMAIN) {
    throw new Error(
      "COOKIE_DOMAIN must be configured for the production CSRF cookie.",
    );
  }
}

export function configureServer(app: Express): void {
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, !origin || allowedOrigins.includes(origin));
      },
      credentials: true,
    }),
  );
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));
}

export function requestSecurityMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
): void {
  const origin = req.get("origin");
  if (origin && !allowedOrigins.includes(origin)) {
    res.status(403).json({ message: "Origem não permitida." });
    return;
  }

  if (safeMethods.has(req.method) || req.path === "/login") {
    next();
    return;
  }

  if (/^Bearer\s+\S+$/i.test(req.get("authorization") ?? "")) {
    next();
    return;
  }

  const cookies = new Map<string, string>();
  for (const cookie of (req.get("cookie") ?? "").split(";")) {
    const separator = cookie.indexOf("=");
    if (separator > 0) {
      cookies.set(
        cookie.slice(0, separator).trim(),
        cookie.slice(separator + 1).trim(),
      );
    }
  }
  if (!cookies.get("erp_session")) {
    next();
    return;
  }

  const csrfCookie = cookies.get("csrf_token");
  const csrfHeader = req.get("x-csrf-token");
  if (!csrfCookie || !csrfHeader) {
    res.status(403).json({ message: "Token CSRF ausente ou inválido." });
    return;
  }

  const cookieBuffer = Buffer.from(csrfCookie);
  const headerBuffer = Buffer.from(csrfHeader);
  if (
    cookieBuffer.length !== headerBuffer.length ||
    !timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    res.status(403).json({ message: "Token CSRF ausente ou inválido." });
    return;
  }

  next();
}

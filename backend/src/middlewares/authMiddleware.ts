import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Interface para mapear a estrutura interna do seu JWT
interface CustomJwtPayload {
  id: number; // mude para string se o seu ID for UUID no banco
}

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers["authorization"];
  const secretKey = process.env.JWT_SECRET;
  if (!secretKey) {
    return res
      .status(500)
      .json({ error: "Configuração de autenticação ausente" });
  }

  const authorizationToken =
    typeof authHeader === "string" && /^Bearer\s+\S+$/i.test(authHeader)
      ? authHeader.replace(/^Bearer\s+/i, "")
      : undefined;
  const sessionCookie = req
    .get("cookie")
    ?.split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith("erp_session="))
    ?.slice("erp_session=".length);
  const token = authorizationToken ?? sessionCookie;

  if (!token) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  try {
    const decoded = jwt.verify(token, secretKey);
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number"
    ) {
      return res.status(401).json({ error: "Sessão inválida ou expirada." });
    }

    const payload: CustomJwtPayload = { id: decoded.id };
    req.user = payload.id;
    next();
  } catch {
    return res.status(401).json({ error: "Sessão inválida ou expirada." });
  }
}

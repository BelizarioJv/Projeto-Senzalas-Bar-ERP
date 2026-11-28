import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma } from "../database/prisma.js";
import { HttpError } from "../errors/HttpError.js";
import { LoginRequestSchema } from "../docs/schemas/LoginRequestSchema.js";
//Controller de login com geraçao JWT token
export class LoginController {
    index = async (req, res, next) => {
        try {
            const data = LoginRequestSchema.parse(req.body);
            const secret = process.env.JWT_SECRET;
            if (!secret) {
                throw new HttpError(500, "Configuração interna do servidor ausente.");
            }
            const user = await prisma.user.findUnique({ where: { user: data.user } });
            if (!user)
                throw new HttpError(401, "Usuário ou senha inválidos.");
            const validPassword = await bcrypt.compare(data.password, user.password);
            if (!validPassword) {
                throw new HttpError(401, "Usuário ou senha inválidos.");
            }
            const token = jwt.sign({ id: user.id }, secret, {
                expiresIn: "1h",
            });
            const isProduction = process.env.NODE_ENV === "production";
            const cookieOptions = {
                httpOnly: true,
                secure: isProduction,
                sameSite: (isProduction ? "none" : "lax"),
                path: "/",
                maxAge: 60 * 60 * 1000,
            };
            const csrfToken = randomBytes(32).toString("hex");
            res.cookie("erp_session", token, cookieOptions);
            res.cookie("csrf_token", csrfToken, {
                ...cookieOptions,
                httpOnly: false,
                domain: process.env.COOKIE_DOMAIN,
            });
            res.json({ authenticated: true });
        }
        catch (error) {
            next(error);
        }
    };
}

import { HttpError } from "../errors/HttpError.js";
import { ZodError } from "zod";
// Middleware de tratamento de erro
export const errorHandler = (err, req, res, _next) => {
    // 1. Tratamento para erros de validação do Zod
    if (err instanceof ZodError) {
        return res.status(400).json({
            message: "Falha na validação dos dados enviados.",
            errors: err.issues.map((e) => ({
                campo: e.path.join("."),
                mensagem: e.message,
            })),
        });
    }
    // 2. Tratamento para seus erros customizados (HttpError)
    if (err instanceof HttpError) {
        if (err.status >= 500) {
            console.error("Internal API error", {
                method: req.method,
                path: req.path,
                error: err,
            });
            return res.status(500).json({ message: "Erro interno do servidor." });
        }
        return res.status(err.status).json({ message: err.message });
    }
    console.error("Unhandled API error", {
        method: req.method,
        path: req.path,
        error: err,
    });
    return res.status(500).json({ message: "Erro interno do servidor." });
};

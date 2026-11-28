import { Prisma } from "@prisma/client";
import { HttpError } from "../errors/HttpError.js";
export function forwardPrismaError(error, next, messages = {}) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
            return next(new HttpError(409, messages.conflict ?? "Registro duplicado."));
        }
        if (error.code === "P2025") {
            return next(new HttpError(404, messages.notFound ?? "Registro não encontrado."));
        }
        if (error.code === "P2003") {
            return next(new HttpError(400, messages.invalidReference ?? "Referência inválida."));
        }
    }
    return next(error);
}

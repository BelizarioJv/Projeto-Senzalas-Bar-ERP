import { Prisma } from "@prisma/client";
import { NextFunction } from "express";
import { HttpError } from "../errors/HttpError.js";

export interface PrismaErrorMessages {
  conflict?: string;
  notFound?: string;
  invalidReference?: string;
}

export function forwardPrismaError(
  error: unknown,
  next: NextFunction,
  messages: PrismaErrorMessages = {},
): void {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return next(
        new HttpError(409, messages.conflict ?? "Registro duplicado."),
      );
    }

    if (error.code === "P2025") {
      return next(
        new HttpError(404, messages.notFound ?? "Registro não encontrado."),
      );
    }

    if (error.code === "P2003") {
      return next(
        new HttpError(400, messages.invalidReference ?? "Referência inválida."),
      );
    }
  }

  return next(error);
}

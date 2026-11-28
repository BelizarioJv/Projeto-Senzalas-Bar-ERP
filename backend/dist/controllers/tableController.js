import { prisma } from "../database/prisma.js";
import { TableIdParamsSchema, TableRequestSchema, UpdateTableRequestSchema, } from "../docs/schemas/TableRequestSchema.js";
import { HttpError } from "../errors/HttpError.js";
import { forwardPrismaError } from "../utils/forwardPrismaError.js";
//Controller para gerenciar as rotas relacionadas às mesas
export class TableController {
    index = async (_req, res, next) => {
        try {
            const tables = await prisma.barTable.findMany({
                orderBy: { number: "asc" },
            });
            res.json({ data: tables });
        }
        catch (error) {
            next(error);
        }
    };
    show = async (req, res, next) => {
        try {
            const { id } = TableIdParamsSchema.parse(req.params);
            const table = await prisma.barTable.findUnique({
                where: { id },
            });
            if (!table) {
                throw new HttpError(404, "Mesa não encontrada.");
            }
            res.json(table);
        }
        catch (error) {
            next(error);
        }
    };
    create = async (req, res, next) => {
        try {
            const body = TableRequestSchema.parse(req.body);
            const table = await prisma.barTable.create({
                data: body,
            });
            res.status(201).json(table);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "Já existe uma mesa com esse número.",
                notFound: "Mesa não encontrada.",
            });
        }
    };
    delete = async (req, res, next) => {
        try {
            const { id } = TableIdParamsSchema.parse(req.params);
            await prisma.barTable.delete({
                where: { id },
            });
            res.status(204).send();
        }
        catch (error) {
            forwardPrismaError(error, next, {
                notFound: "Mesa não encontrada.",
            });
        }
    };
    update = async (req, res, next) => {
        try {
            const { id } = TableIdParamsSchema.parse(req.params);
            const body = UpdateTableRequestSchema.parse(req.body);
            const table = await prisma.barTable.update({
                where: { id },
                data: body,
            });
            res.json(table);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "Já existe uma mesa com esse número.",
                notFound: "Mesa não encontrada.",
            });
        }
    };
}

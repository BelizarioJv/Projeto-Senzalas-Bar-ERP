import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma.js";
import { AddComandaItemRequestSchema, ComandaIdParamsSchema, ComandaItemIdParamsSchema, ComandaListQuerySchema, OpenComandaRequestSchema, } from "../docs/schemas/ComandaRequestSchema.js";
import { HttpError } from "../errors/HttpError.js";
import { forwardPrismaError } from "../utils/forwardPrismaError.js";
const comandaDetails = {
    barTable: {
        select: { id: true, number: true, capacity: true },
    },
    items: {
        orderBy: { createdAt: "asc" },
    },
};
// Função auxiliar para bloquear a comanda durante uma transação, evitando alterações concorrentes
async function lockComanda(tx, id) {
    await tx.$queryRaw `SELECT "id" FROM "Comanda" WHERE "id" = ${id} FOR UPDATE`;
}
export class ComandaController {
    // Listar comandas com filtros opcionais de mesa e status
    index = async (req, res, next) => {
        try {
            const { barTableId, status } = ComandaListQuerySchema.parse(req.query);
            const comandas = await prisma.comanda.findMany({
                where: {
                    ...(barTableId !== undefined && { barTableId }),
                    ...(status && { status }),
                },
                include: comandaDetails,
                orderBy: { openedAt: "desc" },
            });
            res.json({ data: comandas });
        }
        catch (error) {
            next(error);
        }
    };
    //Mostar detalhes de uma comanda específica, incluindo itens e informações da mesa
    show = async (req, res, next) => {
        try {
            const { id } = ComandaIdParamsSchema.parse(req.params);
            const comanda = await prisma.comanda.findUnique({
                where: { id },
                include: comandaDetails,
            });
            if (!comanda) {
                throw new HttpError(404, "Comanda não encontrada.");
            }
            res.json(comanda);
        }
        catch (error) {
            next(error);
        }
    };
    // Abrir uma nova comanda em uma mesa específica, garantindo que a mesa esteja ativa e não possua uma comanda aberta
    open = async (req, res, next) => {
        try {
            const { barTableId } = OpenComandaRequestSchema.parse(req.body);
            const comanda = await prisma.$transaction(async (tx) => {
                await tx.$queryRaw `
          SELECT "id" FROM "RestaurantTable" WHERE "id" = ${barTableId} FOR UPDATE
        `;
                const table = await tx.barTable.findUnique({
                    where: { id: barTableId },
                });
                if (!table || !table.isActive) {
                    throw new HttpError(404, "Mesa não encontrada ou inativa.");
                }
                const openComanda = await tx.comanda.findFirst({
                    where: { barTableId, status: "ABERTA" },
                    select: { id: true },
                });
                if (openComanda) {
                    throw new HttpError(409, "A mesa já possui uma comanda aberta.");
                }
                return tx.comanda.create({
                    data: { barTableId },
                    include: comandaDetails,
                });
            });
            res.status(201).json(comanda);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "A mesa já possui uma comanda aberta.",
                notFound: "Comanda ou item não encontrado.",
            });
        }
    };
    // Adicionar um item a uma comanda existente, verificando o estoque do produto e atualizando o total da comanda
    addItem = async (req, res, next) => {
        try {
            const { id } = ComandaIdParamsSchema.parse(req.params);
            const body = AddComandaItemRequestSchema.parse(req.body);
            const comanda = await prisma.$transaction(async (tx) => {
                await lockComanda(tx, id);
                const currentComanda = await tx.comanda.findUnique({
                    where: { id },
                    select: { id: true, status: true },
                });
                if (!currentComanda) {
                    throw new HttpError(404, "Comanda não encontrada.");
                }
                if (currentComanda.status !== "ABERTA") {
                    throw new HttpError(409, "Só é possível alterar uma comanda aberta.");
                }
                const product = await tx.product.findUnique({
                    where: { id: body.productId },
                    select: {
                        id: true,
                        name: true,
                        salePrice: true,
                        currentQuantity: true,
                        status: true,
                    },
                });
                if (!product || product.status !== "ATIVO") {
                    throw new HttpError(404, "Produto não encontrado ou inativo.");
                }
                if (product.currentQuantity < body.quantity) {
                    throw new HttpError(400, `Estoque insuficiente para "${product.name}". Disponível: ${product.currentQuantity}.`);
                }
                const updatedStock = await tx.product.updateMany({
                    where: {
                        id: product.id,
                        currentQuantity: { gte: body.quantity },
                        status: "ATIVO",
                    },
                    data: { currentQuantity: { decrement: body.quantity } },
                });
                if (updatedStock.count !== 1) {
                    throw new HttpError(400, "Estoque insuficiente.");
                }
                const unitPrice = new Prisma.Decimal(product.salePrice);
                const subtotal = unitPrice.mul(body.quantity).toDecimalPlaces(2);
                const item = await tx.comandaItem.create({
                    data: {
                        comandaId: id,
                        productId: product.id,
                        productName: product.name,
                        quantity: body.quantity,
                        unitPrice,
                        subtotal,
                    },
                });
                await tx.comanda.update({
                    where: { id },
                    data: { total: { increment: subtotal } },
                });
                await tx.stockMovement.create({
                    data: {
                        productId: product.id,
                        comandaId: id,
                        comandaItemId: item.id,
                        movementType: "SAIDA",
                        quantity: body.quantity,
                        observations: `Saída por comanda #${id}`,
                    },
                });
                return tx.comanda.findUniqueOrThrow({
                    where: { id },
                    include: comandaDetails,
                });
            });
            res.status(201).json(comanda);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "A mesa já possui uma comanda aberta.",
                notFound: "Comanda ou item não encontrado.",
                invalidReference: "Mesa ou produto inválido.",
            });
        }
    };
    // Remover um item de uma comanda existente, restaurando o estoque do produto e atualizando o total da comanda
    removeItem = async (req, res, next) => {
        try {
            const { id, itemId } = ComandaItemIdParamsSchema.parse(req.params);
            const comanda = await prisma.$transaction(async (tx) => {
                await lockComanda(tx, id);
                const currentComanda = await tx.comanda.findUnique({
                    where: { id },
                    select: { id: true, status: true, total: true },
                });
                if (!currentComanda) {
                    throw new HttpError(404, "Comanda não encontrada.");
                }
                if (currentComanda.status !== "ABERTA") {
                    throw new HttpError(409, "Só é possível alterar uma comanda aberta.");
                }
                const item = await tx.comandaItem.findFirst({
                    where: { id: itemId, comandaId: id, cancelledAt: null },
                });
                if (!item) {
                    throw new HttpError(404, "Item ativo não encontrado nesta comanda.");
                }
                await tx.product.update({
                    where: { id: item.productId },
                    data: { currentQuantity: { increment: item.quantity } },
                });
                await tx.comandaItem.update({
                    where: { id: item.id },
                    data: { cancelledAt: new Date() },
                });
                await tx.stockMovement.create({
                    data: {
                        productId: item.productId,
                        comandaId: id,
                        comandaItemId: item.id,
                        movementType: "ENTRADA",
                        quantity: item.quantity,
                        observations: `Estorno do item #${item.id} da comanda #${id}`,
                    },
                });
                await tx.comanda.update({
                    where: { id },
                    data: {
                        total: new Prisma.Decimal(currentComanda.total)
                            .minus(item.subtotal)
                            .toDecimalPlaces(2),
                    },
                });
                return tx.comanda.findUniqueOrThrow({
                    where: { id },
                    include: comandaDetails,
                });
            });
            res.json(comanda);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "A mesa já possui uma comanda aberta.",
                notFound: "Comanda ou item não encontrado.",
            });
        }
    };
    // Fechar uma comanda existente, garantindo que ela tenha itens ativos e atualizando seu status e data de fechamento
    close = async (req, res, next) => {
        try {
            const { id } = ComandaIdParamsSchema.parse(req.params);
            const comanda = await prisma.$transaction(async (tx) => {
                await lockComanda(tx, id);
                const currentComanda = await tx.comanda.findUnique({
                    where: { id },
                    select: { id: true, status: true },
                });
                if (!currentComanda) {
                    throw new HttpError(404, "Comanda não encontrada.");
                }
                if (currentComanda.status !== "ABERTA") {
                    throw new HttpError(409, "A comanda não está aberta.");
                }
                const activeItems = await tx.comandaItem.count({
                    where: { comandaId: id, cancelledAt: null },
                });
                if (activeItems === 0) {
                    throw new HttpError(400, "Não é possível fechar uma comanda vazia.");
                }
                return tx.comanda.update({
                    where: { id },
                    data: { status: "FECHADA", closedAt: new Date() },
                    include: comandaDetails,
                });
            });
            res.json(comanda);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "A mesa já possui uma comanda aberta.",
                notFound: "Comanda ou item não encontrado.",
            });
        }
    };
    // Cancelar uma comanda existente, restaurando o estoque dos itens e atualizando seu status e data de fechamento
    cancel = async (req, res, next) => {
        try {
            const { id } = ComandaIdParamsSchema.parse(req.params);
            const comanda = await prisma.$transaction(async (tx) => {
                await lockComanda(tx, id);
                const currentComanda = await tx.comanda.findUnique({
                    where: { id },
                    select: { id: true, status: true },
                });
                if (!currentComanda) {
                    throw new HttpError(404, "Comanda não encontrada.");
                }
                if (currentComanda.status !== "ABERTA") {
                    throw new HttpError(409, "Só é possível cancelar uma comanda aberta.");
                }
                const items = await tx.comandaItem.findMany({
                    where: { comandaId: id, cancelledAt: null },
                });
                const cancelledAt = new Date();
                for (const item of items) {
                    await tx.product.update({
                        where: { id: item.productId },
                        data: { currentQuantity: { increment: item.quantity } },
                    });
                    await tx.comandaItem.update({
                        where: { id: item.id },
                        data: { cancelledAt },
                    });
                    await tx.stockMovement.create({
                        data: {
                            productId: item.productId,
                            comandaId: id,
                            comandaItemId: item.id,
                            movementType: "ENTRADA",
                            quantity: item.quantity,
                            observations: `Estorno do cancelamento da comanda #${id}`,
                        },
                    });
                }
                return tx.comanda.update({
                    where: { id },
                    data: { status: "CANCELADA", closedAt: cancelledAt },
                    include: comandaDetails,
                });
            });
            res.json(comanda);
        }
        catch (error) {
            forwardPrismaError(error, next, {
                conflict: "A mesa já possui uma comanda aberta.",
                notFound: "Comanda ou item não encontrado.",
            });
        }
    };
}

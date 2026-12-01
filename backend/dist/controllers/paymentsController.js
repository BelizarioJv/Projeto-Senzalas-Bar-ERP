import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../database/prisma.js";
import { HttpError } from "../errors/HttpError.js";
import { createMercadoPagoPixPayment, getMercadoPagoPayment, } from "../services/mercadoPago.service.js";
import { isValidMercadoPagoSignature } from "../utils/mercadoPagoWebhookSignature.js";
const createPixPaymentSchema = z.object({
    saleId: z.number().int().positive(),
    payerEmail: z.string().email(),
});
export const createPixPayment = async (req, res, next) => {
    try {
        const body = createPixPaymentSchema.parse(req.body);
        if (!req.user) {
            throw new HttpError(401, "Usuário não autenticado.");
        }
        const sale = await prisma.sale.findFirst({
            where: {
                id: body.saleId,
                userId: req.user,
            },
            select: {
                id: true,
                total: true,
                payment: true,
                paymentStatus: true,
                mercadoPagoPaymentId: true,
            },
        });
        if (!sale) {
            throw new HttpError(404, "Venda não encontrada.");
        }
        if (sale.payment !== "PIX") {
            throw new HttpError(400, "A venda não foi criada com pagamento Pix.");
        }
        if (sale.paymentStatus !== "PENDENTE") {
            throw new HttpError(409, "A venda não está aguardando pagamento Pix.");
        }
        const payment = sale.mercadoPagoPaymentId
            ? await getMercadoPagoPayment(sale.mercadoPagoPaymentId)
            : await createMercadoPagoPixPayment({
                saleId: sale.id,
                amount: Number(sale.total),
                payerEmail: body.payerEmail,
            });
        if (payment.id !== undefined) {
            await prisma.sale.updateMany({
                where: {
                    id: sale.id,
                    paymentStatus: "PENDENTE",
                },
                data: {
                    mercadoPagoPaymentId: String(payment.id),
                },
            });
        }
        const transactionData = payment.point_of_interaction?.transaction_data;
        return res.status(200).json({
            paymentId: payment.id === undefined ? null : String(payment.id),
            status: payment.status ?? null,
            qrCode: transactionData?.qr_code ?? null,
            qrCodeBase64: transactionData?.qr_code_base64 ?? null,
            ticketUrl: transactionData?.ticket_url ?? null,
        });
    }
    catch (error) {
        next(error);
    }
};
export const receivePixWebhook = async (req, res, next) => {
    const eventType = typeof req.query.type === "string" ? req.query.type : req.body?.type;
    if (eventType !== "payment") {
        res.sendStatus(200);
        return;
    }
    const webhookSecret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    if (!webhookSecret) {
        res
            .status(503)
            .json({ message: "Webhook do Mercado Pago não configurado." });
        return;
    }
    const dataId = typeof req.query["data.id"] === "string" ? req.query["data.id"] : undefined;
    if (!dataId ||
        !isValidMercadoPagoSignature({
            signature: req.get("x-signature"),
            requestId: req.get("x-request-id"),
            dataId,
            secret: webhookSecret,
        })) {
        res.sendStatus(401);
        return;
    }
    try {
        const payment = await getMercadoPagoPayment(dataId);
        if (String(payment.id) !== dataId) {
            res.sendStatus(200);
            return;
        }
        await applyMercadoPagoPayment(payment);
        res.sendStatus(200);
    }
    catch (error) {
        next(error);
    }
};
async function applyMercadoPagoPayment(payment) {
    if (payment.id === undefined ||
        payment.payment_method_id !== "pix" ||
        payment.currency_id !== "BRL" ||
        !payment.external_reference ||
        !/^\d+$/.test(payment.external_reference)) {
        return;
    }
    const saleId = Number(payment.external_reference);
    if (!Number.isSafeInteger(saleId) ||
        String(saleId) !== payment.external_reference) {
        return;
    }
    const paymentId = String(payment.id);
    await prisma.$transaction(async (tx) => {
        const sale = await tx.sale.findUnique({
            where: { id: saleId },
            include: { products: true },
        });
        if (!sale ||
            sale.payment !== "PIX" ||
            sale.paymentStatus !== "PENDENTE" ||
            (sale.mercadoPagoPaymentId && sale.mercadoPagoPaymentId !== paymentId) ||
            payment.transaction_amount === undefined ||
            !new Prisma.Decimal(payment.transaction_amount).equals(sale.total)) {
            return;
        }
        const nextStatus = payment.status === "approved"
            ? "PAGO_PIX"
            : payment.status === "cancelled" || payment.status === "rejected"
                ? "CANCELADO"
                : null;
        if (!nextStatus) {
            return;
        }
        const updated = await tx.sale.updateMany({
            where: {
                id: sale.id,
                payment: "PIX",
                paymentStatus: "PENDENTE",
            },
            data: {
                paymentStatus: nextStatus,
                mercadoPagoPaymentId: paymentId,
            },
        });
        if (updated.count !== 1 || nextStatus !== "CANCELADO") {
            return;
        }
        for (const item of sale.products) {
            await tx.product.update({
                where: { id: item.productId },
                data: {
                    currentQuantity: {
                        increment: item.quantity,
                    },
                },
            });
            await tx.stockMovement.create({
                data: {
                    productId: item.productId,
                    saleId: sale.id,
                    movementType: "ENTRADA",
                    quantity: item.quantity,
                    observations: `Pagamento Pix cancelado/rejeitado na venda #${sale.id}`,
                },
            });
        }
    });
}

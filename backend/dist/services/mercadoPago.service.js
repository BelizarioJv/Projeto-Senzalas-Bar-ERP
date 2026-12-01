import { MercadoPagoConfig, Payment } from "mercadopago";
import { HttpError } from "../errors/HttpError.js";
function getPaymentClient() {
    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if (!accessToken) {
        throw new HttpError(503, "Mercado Pago não está configurado.");
    }
    return new Payment(new MercadoPagoConfig({ accessToken }));
}
function getWebhookUrl() {
    const webhookUrl = process.env.MERCADO_PAGO_WEBHOOK_URL;
    if (!webhookUrl) {
        throw new HttpError(503, "URL do webhook do Mercado Pago não configurada.");
    }
    let parsedUrl;
    try {
        parsedUrl = new URL(webhookUrl);
    }
    catch {
        throw new HttpError(500, "URL do webhook do Mercado Pago inválida.");
    }
    if (!["http:", "https:"].includes(parsedUrl.protocol) ||
        (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:")) {
        throw new HttpError(500, "A URL do webhook deve usar HTTPS em produção.");
    }
    return parsedUrl.toString();
}
export async function createMercadoPagoPixPayment(input) {
    const webhookSecret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    if (!webhookSecret) {
        throw new HttpError(503, "Segredo do webhook do Mercado Pago não configurado.");
    }
    return getPaymentClient().create({
        body: {
            transaction_amount: input.amount,
            description: `Venda #${input.saleId}`,
            payment_method_id: "pix",
            external_reference: String(input.saleId),
            notification_url: getWebhookUrl(),
            payer: {
                email: input.payerEmail,
            },
        },
        requestOptions: {
            idempotencyKey: `sale-${input.saleId}-pix`,
        },
    });
}
export async function getMercadoPagoPayment(paymentId) {
    return getPaymentClient().get({ id: paymentId });
}

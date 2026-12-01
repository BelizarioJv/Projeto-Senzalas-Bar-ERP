import express from "express";
import { createHmac } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { errorHandler } from "@/middlewares/errorMiddleware.js";
import { paymentRouter, paymentWebhookRouter } from "@/routes/paymentsRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";
import {
  createMercadoPagoPixPayment,
  getMercadoPagoPayment,
} from "@/services/mercadoPago.service.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    sale: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    product: {
      update: vi.fn(),
    },
    stockMovement: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/services/mercadoPago.service.js", () => ({
  createMercadoPagoPixPayment: vi.fn(),
  getMercadoPagoPayment: vi.fn(),
}));

const transactionClient = {
  sale: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
  },
  product: {
    update: vi.fn(),
  },
  stockMovement: {
    create: vi.fn(),
  },
};

const authenticatedApp = createAuthenticatedApp("/payments", paymentRouter);
const webhookApp = express();
webhookApp.use(express.json());
webhookApp.use("/payments/webhook", paymentWebhookRouter);
webhookApp.use(errorHandler);

function useTransactionClient() {
  vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
    if (typeof callback !== "function") {
      throw new Error("Expected an interactive transaction callback");
    }

    return callback(transactionClient as never) as never;
  });
}

function signedNotification(paymentId: string, eventType = "payment") {
  const requestId = "test-request-123";
  const timestamp = "1704908010";
  const secret = "test-webhook-secret";
  const manifest = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const signature = createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  return {
    requestId,
    signature: `ts=${timestamp},v1=${signature}`,
    path: `/payments/webhook/?data.id=${paymentId}&type=${eventType}`,
  };
}

describe("Mercado Pago Pix routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    process.env.MERCADO_PAGO_WEBHOOK_SECRET = "test-webhook-secret";
    vi.clearAllMocks();
    useTransactionClient();
  });

  it("creates a Pix payment using the persisted sale total", async () => {
    vi.mocked(prisma.sale.findFirst).mockResolvedValue({
      id: 21,
      total: 18,
      payment: "PIX",
      paymentStatus: "PENDENTE",
      mercadoPagoPaymentId: null,
    } as never);
    vi.mocked(prisma.sale.updateMany).mockResolvedValue({ count: 1 } as never);
    vi.mocked(createMercadoPagoPixPayment).mockResolvedValue({
      id: 500,
      status: "pending",
      payment_method_id: "pix",
      currency_id: "BRL",
      external_reference: "21",
      transaction_amount: 18,
      point_of_interaction: {
        transaction_data: {
          qr_code: "pix-copy-code",
          qr_code_base64: "cXItY29kZQ==",
        },
      },
    } as never);
    vi.mocked(transactionClient.sale.findUnique).mockResolvedValue(null);

    const response = await authenticatedRequest(authenticatedApp)
      .post("/payments/pix")
      .send({ saleId: 21, payerEmail: "buyer@example.com" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      paymentId: "500",
      status: "pending",
      qrCode: "pix-copy-code",
      qrCodeBase64: "cXItY29kZQ==",
      ticketUrl: null,
    });
    expect(createMercadoPagoPixPayment).toHaveBeenCalledWith({
      saleId: 21,
      amount: 18,
      payerEmail: "buyer@example.com",
    });
    expect(prisma.sale.updateMany).toHaveBeenCalledWith({
      where: { id: 21, paymentStatus: "PENDENTE" },
      data: { mercadoPagoPaymentId: "500" },
    });
  });

  it("marks the matching pending sale paid after a signed approved notification", async () => {
    const notification = signedNotification("500");
    vi.mocked(getMercadoPagoPayment).mockResolvedValue({
      id: 500,
      status: "approved",
      payment_method_id: "pix",
      currency_id: "BRL",
      external_reference: "21",
      transaction_amount: 18,
    } as never);
    vi.mocked(transactionClient.sale.findUnique).mockResolvedValue({
      id: 21,
      total: 18,
      payment: "PIX",
      paymentStatus: "PENDENTE",
      mercadoPagoPaymentId: "500",
      products: [],
    } as never);
    vi.mocked(transactionClient.sale.updateMany).mockResolvedValue({
      count: 1,
    } as never);

    const response = await request(webhookApp)
      .post(notification.path)
      .set("x-request-id", notification.requestId)
      .set("x-signature", notification.signature);

    expect(response.status).toBe(200);
    expect(getMercadoPagoPayment).toHaveBeenCalledWith("500");
    expect(transactionClient.sale.updateMany).toHaveBeenCalledWith({
      where: {
        id: 21,
        payment: "PIX",
        paymentStatus: "PENDENTE",
      },
      data: {
        paymentStatus: "PAGO_PIX",
        mercadoPagoPaymentId: "500",
      },
    });
  });

  it("does not fetch or update a payment with an invalid webhook signature", async () => {
    const notification = signedNotification("500");
    const response = await request(webhookApp)
      .post(notification.path)
      .set("x-request-id", notification.requestId)
      .set("x-signature", "ts=1704908010,v1=invalid");

    expect(response.status).toBe(401);
    expect(getMercadoPagoPayment).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("restores reserved stock only once when Mercado Pago cancels the payment", async () => {
    const notification = signedNotification("500");
    vi.mocked(getMercadoPagoPayment).mockResolvedValue({
      id: 500,
      status: "cancelled",
      payment_method_id: "pix",
      currency_id: "BRL",
      external_reference: "21",
      transaction_amount: 18,
    } as never);
    vi.mocked(transactionClient.sale.findUnique).mockResolvedValue({
      id: 21,
      total: 18,
      payment: "PIX",
      paymentStatus: "PENDENTE",
      mercadoPagoPaymentId: "500",
      products: [{ productId: 5, quantity: 2 }],
    } as never);
    vi.mocked(transactionClient.sale.updateMany)
      .mockResolvedValueOnce({ count: 1 } as never)
      .mockResolvedValueOnce({ count: 0 } as never);

    const makeRequest = () =>
      request(webhookApp)
        .post(notification.path)
        .set("x-request-id", notification.requestId)
        .set("x-signature", notification.signature);
    const response = await makeRequest();
    const duplicateResponse = await makeRequest();

    expect(response.status).toBe(200);
    expect(duplicateResponse.status).toBe(200);
    expect(transactionClient.sale.updateMany).toHaveBeenCalledTimes(2);
    expect(transactionClient.product.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { currentQuantity: { increment: 2 } },
    });
    expect(transactionClient.product.update).toHaveBeenCalledTimes(1);
    expect(transactionClient.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        saleId: 21,
        productId: 5,
        movementType: "ENTRADA",
        quantity: 2,
      }),
    });
  });
});

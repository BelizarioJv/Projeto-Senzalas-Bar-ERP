import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { comandaRouter } from "@/routes/comandaRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    comanda: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    barTable: { findUnique: vi.fn() },
    product: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    comandaItem: {
      count: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    stockMovement: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const transactionClient = {
  $queryRaw: vi.fn(),
  comanda: {
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  barTable: { findUnique: vi.fn() },
  product: {
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  comandaItem: {
    count: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  },
  stockMovement: { create: vi.fn() },
};

const app = createAuthenticatedApp("/comandas", comandaRouter);

function useTransactionClient() {
  vi.mocked(prisma.$transaction).mockImplementation(async (callback) => {
    if (typeof callback !== "function") {
      throw new Error("Expected an interactive transaction callback");
    }

    return callback(transactionClient as never) as never;
  });
}

//Teste de integração para as rotas de comanda, cobrindo cenários como listagem, abertura, adição e remoção de itens, fechamento e cancelamento de comandas.
describe("comanda routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    vi.clearAllMocks();
    useTransactionClient();
  });

  it("lists comandas with supported filters", async () => {
    vi.mocked(prisma.comanda.findMany).mockResolvedValue([] as never);

    const response = await authenticatedRequest(app)
      .get("/comandas")
      .query({ barTableId: 3, status: "ABERTA" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
    expect(prisma.comanda.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { barTableId: 3, status: "ABERTA" },
      }),
    );
  });

  it("opens a comanda for an active table that has no open comanda", async () => {
    vi.mocked(transactionClient.barTable.findUnique).mockResolvedValue({
      id: 3,
      isActive: true,
    } as never);
    vi.mocked(transactionClient.comanda.findFirst).mockResolvedValue(null);
    vi.mocked(transactionClient.comanda.create).mockResolvedValue({
      id: 7,
      barTableId: 3,
      status: "ABERTA",
    } as never);

    const response = await authenticatedRequest(app)
      .post("/comandas")
      .send({ barTableId: 3 });

    expect(response.status).toBe(201);
    expect(transactionClient.$queryRaw).toHaveBeenCalled();
    expect(transactionClient.comanda.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { barTableId: 3 } }),
    );
  });

  it("rejects opening a second comanda on an occupied table", async () => {
    vi.mocked(transactionClient.barTable.findUnique).mockResolvedValue({
      id: 3,
      isActive: true,
    } as never);
    vi.mocked(transactionClient.comanda.findFirst).mockResolvedValue({
      id: 6,
    } as never);

    const response = await authenticatedRequest(app)
      .post("/comandas")
      .send({ barTableId: 3 });

    expect(response.status).toBe(409);
    expect(transactionClient.comanda.create).not.toHaveBeenCalled();
  });

  it("adds an item at the database sale price and updates inventory and total", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
    } as never);
    vi.mocked(transactionClient.product.findUnique).mockResolvedValue({
      id: 10,
      name: "Suco",
      salePrice: new Prisma.Decimal("4.25"),
      currentQuantity: 8,
      status: "ATIVO",
    } as never);
    vi.mocked(transactionClient.product.updateMany).mockResolvedValue({
      count: 1,
    } as never);
    vi.mocked(transactionClient.comandaItem.create).mockResolvedValue({
      id: 17,
    } as never);
    vi.mocked(transactionClient.comanda.findUniqueOrThrow).mockResolvedValue({
      id: 7,
      total: new Prisma.Decimal("8.50"),
    } as never);

    const response = await authenticatedRequest(app)
      .post("/comandas/7/items")
      .send({ productId: 10, quantity: 2 });

    expect(response.status).toBe(201);
    expect(transactionClient.comandaItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        comandaId: 7,
        productId: 10,
        productName: "Suco",
        quantity: 2,
        unitPrice: new Prisma.Decimal("4.25"),
        subtotal: new Prisma.Decimal("8.50"),
      }),
    });
    expect(transactionClient.product.updateMany).toHaveBeenCalledWith({
      where: {
        id: 10,
        currentQuantity: { gte: 2 },
        status: "ATIVO",
      },
      data: { currentQuantity: { decrement: 2 } },
    });
    expect(transactionClient.comanda.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { total: { increment: new Prisma.Decimal("8.50") } },
    });
    expect(transactionClient.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        comandaId: 7,
        comandaItemId: 17,
        movementType: "SAIDA",
        quantity: 2,
      }),
    });
  });

  it("does not add items when stock is insufficient", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
    } as never);
    vi.mocked(transactionClient.product.findUnique).mockResolvedValue({
      id: 10,
      name: "Suco",
      salePrice: new Prisma.Decimal("4.25"),
      currentQuantity: 1,
      status: "ATIVO",
    } as never);

    const response = await authenticatedRequest(app)
      .post("/comandas/7/items")
      .send({ productId: 10, quantity: 2 });

    expect(response.status).toBe(400);
    expect(transactionClient.comandaItem.create).not.toHaveBeenCalled();
    expect(transactionClient.product.updateMany).not.toHaveBeenCalled();
  });

  it("removes an item by cancelling its record and restoring stock", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
      total: new Prisma.Decimal("8.50"),
    } as never);
    vi.mocked(transactionClient.comandaItem.findFirst).mockResolvedValue({
      id: 17,
      productId: 10,
      quantity: 2,
      subtotal: new Prisma.Decimal("8.50"),
    } as never);
    vi.mocked(transactionClient.comanda.findUniqueOrThrow).mockResolvedValue({
      id: 7,
      total: new Prisma.Decimal("0"),
    } as never);

    const response = await authenticatedRequest(app).delete(
      "/comandas/7/items/17",
    );

    expect(response.status).toBe(200);
    expect(transactionClient.product.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { currentQuantity: { increment: 2 } },
    });
    expect(transactionClient.comandaItem.update).toHaveBeenCalledWith({
      where: { id: 17 },
      data: { cancelledAt: expect.any(Date) },
    });
    expect(transactionClient.comanda.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { total: new Prisma.Decimal("0") },
    });
  });

  it("closes a non-empty open comanda", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
    } as never);
    vi.mocked(transactionClient.comandaItem.count).mockResolvedValue(1);
    vi.mocked(transactionClient.comanda.update).mockResolvedValue({
      id: 7,
      status: "FECHADA",
    } as never);

    const response = await authenticatedRequest(app).post(
      "/comandas/7/close",
    );

    expect(response.status).toBe(200);
    expect(transactionClient.comanda.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 7 },
        data: { status: "FECHADA", closedAt: expect.any(Date) },
      }),
    );
  });

  it("rejects closing an empty comanda", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
    } as never);
    vi.mocked(transactionClient.comandaItem.count).mockResolvedValue(0);

    const response = await authenticatedRequest(app).post(
      "/comandas/7/close",
    );

    expect(response.status).toBe(400);
    expect(transactionClient.comanda.update).not.toHaveBeenCalled();
  });

  it("cancels a comanda and restores every active item to inventory", async () => {
    vi.mocked(transactionClient.comanda.findUnique).mockResolvedValue({
      id: 7,
      status: "ABERTA",
    } as never);
    vi.mocked(transactionClient.comandaItem.findMany).mockResolvedValue([
      { id: 17, productId: 10, quantity: 2 },
    ] as never);
    vi.mocked(transactionClient.comanda.update).mockResolvedValue({
      id: 7,
      status: "CANCELADA",
    } as never);

    const response = await authenticatedRequest(app).post(
      "/comandas/7/cancel",
    );

    expect(response.status).toBe(200);
    expect(transactionClient.product.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { currentQuantity: { increment: 2 } },
    });
    expect(transactionClient.stockMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        comandaId: 7,
        comandaItemId: 17,
        movementType: "ENTRADA",
        quantity: 2,
      }),
    });
    expect(transactionClient.comanda.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          status: "CANCELADA",
          closedAt: expect.any(Date),
        },
      }),
    );
  });
});

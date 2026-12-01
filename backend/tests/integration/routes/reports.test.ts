import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { reportsRouter } from "@/routes/reportsRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    purchase: { findMany: vi.fn(), aggregate: vi.fn() },
    sale: { findMany: vi.fn(), aggregate: vi.fn() },
    product: { findMany: vi.fn() },
    comanda: { findMany: vi.fn() },
    barTable: { findMany: vi.fn() },
  },
}));

const app = createAuthenticatedApp("/reports", reportsRouter);

//Testes de relatórios de compras, vendas, resumo financeiro, inventário, produtos mais vendidos, comandas e mesas
describe("reports", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    vi.clearAllMocks();
  });

  it("reports purchases and sums their totals for the requested period", async () => {
    vi.mocked(prisma.purchase.findMany).mockResolvedValue([
      {
        id: 1,
        createdAt: new Date("2026-11-12T10:00:00.000Z"),
        total: new Prisma.Decimal("24.50"),
        supplier: { id: 2, name: "Fornecedor" },
        products: [
          {
            product: { id: 3, name: "Produto" },
            quantity: 2,
            price: new Prisma.Decimal("12.25"),
          },
        ],
      },
    ] as never);

    const response = await authenticatedRequest(app)
      .get("/reports/purchases")
      .query({ startDate: "2026-11-01", endDate: "2026-11-30" });

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalPurchases: 1,
      totalAmount: 24.5,
    });
    expect(prisma.purchase.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date("2026-11-01T00:00:00.000Z"),
            lt: new Date("2026-12-01T00:00:00.000Z"),
          },
        },
      }),
    );
  });

  it("reports sales and sums their totals for the requested period", async () => {
    vi.mocked(prisma.sale.findMany).mockResolvedValue([
      {
        id: 1,
        createdAt: new Date("2026-11-12T10:00:00.000Z"),
        total: new Prisma.Decimal("38.75"),
        customer: { id: 2, name: "Cliente" },
        products: [
          {
            product: { id: 3, name: "Produto" },
            quantity: 1,
            price: new Prisma.Decimal("38.75"),
          },
        ],
      },
    ] as never);

    const response = await authenticatedRequest(app)
      .get("/reports/sales")
      .query({ startDate: "2026-11-01", endDate: "2026-11-30" });

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalSales: 1,
      totalAmount: 38.75,
    });
    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date("2026-11-01T00:00:00.000Z"),
            lt: new Date("2026-12-01T00:00:00.000Z"),
          },
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
        },
      }),
    );
  });

  it("calculates revenue, expenses and net profit in the financial summary", async () => {
    vi.mocked(prisma.sale.aggregate).mockResolvedValue({
      _sum: { total: new Prisma.Decimal("100.00") },
      _count: { id: 3 },
    } as never);
    vi.mocked(prisma.purchase.aggregate).mockResolvedValue({
      _sum: { total: new Prisma.Decimal("42.50") },
      _count: { id: 2 },
    } as never);

    const response = await authenticatedRequest(app)
      .get("/reports/financial-summary")
      .query({ startDate: "2026-11-01", endDate: "2026-11-30" });

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      salesCount: 3,
      purchasesCount: 2,
      totalRevenue: 100,
      totalExpenses: 42.5,
      netProfit: 57.5,
    });
    expect(prisma.sale.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date("2026-11-01T00:00:00.000Z"),
            lt: new Date("2026-12-01T00:00:00.000Z"),
          },
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
        },
      }),
    );
  });

  it("reports inventory value and identifies products with low stock", async () => {
    vi.mocked(prisma.product.findMany).mockResolvedValue([
      {
        id: 1,
        name: "Estoque baixo",
        currentQuantity: 2,
        minimumQuantity: 3,
        salePrice: new Prisma.Decimal("10.00"),
      },
      {
        id: 2,
        name: "Estoque suficiente",
        currentQuantity: 8,
        minimumQuantity: 3,
        salePrice: new Prisma.Decimal("5.00"),
      },
    ] as never);

    const response = await authenticatedRequest(app).get("/reports/inventory");

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalProducts: 2,
      lowStockCount: 1,
      totalInventoryValue: 60,
    });
    expect(response.body.lowStockProducts).toHaveLength(1);
    expect(response.body.lowStockProducts[0].name).toBe("Estoque baixo");
    expect(response.body.data[0]).toMatchObject({
      currentQuantity: 2,
      minimumQuantity: 3,
    });
    expect(response.body.data[0]).toHaveProperty("salePrice");
  });

  it("ranks top-selling products by quantity and applies the requested limit", async () => {
    vi.mocked(prisma.sale.findMany).mockResolvedValue([
      {
        products: [
          {
            productId: 1,
            quantity: 5,
            subtotal: new Prisma.Decimal("25.00"),
            product: { name: "Produto B" },
          },
          {
            productId: 2,
            quantity: 5,
            subtotal: new Prisma.Decimal("15.00"),
            product: { name: "Produto A" },
          },
          {
            productId: 3,
            quantity: 2,
            subtotal: new Prisma.Decimal("20.00"),
            product: { name: "Produto C" },
          },
        ],
      },
    ] as never);

    const response = await authenticatedRequest(app)
      .get("/reports/top-products")
      .query({
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        limit: "2",
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      {
        productId: 2,
        productName: "Produto A",
        totalQuantitySold: 5,
        totalRevenue: 15,
      },
      {
        productId: 1,
        productName: "Produto B",
        totalQuantitySold: 5,
        totalRevenue: 25,
      },
    ]);
    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            gte: new Date("2026-11-01T00:00:00.000Z"),
            lt: new Date("2026-12-01T00:00:00.000Z"),
          },
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
        },
      }),
    );
  });

  it("reports closed revenue separately from open and cancelled comandas", async () => {
    vi.mocked(prisma.comanda.findMany).mockResolvedValue([
      {
        id: 1,
        barTableId: 2,
        status: "FECHADA",
        total: new Prisma.Decimal("19.90"),
        openedAt: new Date("2026-11-03T10:00:00.000Z"),
        closedAt: new Date("2026-11-03T11:00:00.000Z"),
        barTable: { id: 2, number: 5 },
        items: [],
      },
      {
        id: 2,
        barTableId: 2,
        status: "ABERTA",
        total: new Prisma.Decimal("4.00"),
        openedAt: new Date("2026-11-04T10:00:00.000Z"),
        closedAt: null,
        barTable: { id: 2, number: 5 },
        items: [],
      },
      {
        id: 3,
        barTableId: 4,
        status: "CANCELADA",
        total: new Prisma.Decimal("30.00"),
        openedAt: new Date("2026-11-05T10:00:00.000Z"),
        closedAt: new Date("2026-11-05T10:30:00.000Z"),
        barTable: { id: 4, number: 8 },
        items: [],
      },
    ] as never);

    const response = await authenticatedRequest(app)
      .get("/reports/comandas")
      .query({ startDate: "2026-11-01", endDate: "2026-11-30" });

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalComandas: 3,
      openComandas: 1,
      closedComandas: 1,
      cancelledComandas: 1,
      totalClosedAmount: 19.9,
    });
    expect(response.body.byTable).toEqual([
      {
        barTableId: 2,
        tableNumber: 5,
        totalComandas: 2,
        closedComandas: 1,
        totalClosedAmount: 19.9,
      },
      {
        barTableId: 4,
        tableNumber: 8,
        totalComandas: 1,
        closedComandas: 0,
        totalClosedAmount: 0,
      },
    ]);
    expect(prisma.comanda.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          openedAt: {
            gte: new Date("2026-11-01T00:00:00.000Z"),
            lt: new Date("2026-12-01T00:00:00.000Z"),
          },
        },
      }),
    );
  });

  it("summarizes closed comanda totals per table", async () => {
    vi.mocked(prisma.barTable.findMany).mockResolvedValue([
      {
        id: 1,
        number: 2,
        capacity: 4,
        isActive: true,
        comandas: [
          { status: "FECHADA", total: new Prisma.Decimal("12.50") },
          { status: "ABERTA", total: new Prisma.Decimal("5.00") },
        ],
      },
      {
        id: 2,
        number: 3,
        capacity: 4,
        isActive: true,
        comandas: [],
      },
    ] as never);

    const response = await authenticatedRequest(app).get("/reports/tables");

    expect(response.status).toBe(200);
    expect(response.body.summary).toEqual({
      totalTables: 2,
      usedTables: 1,
      totalComandas: 2,
      totalClosedAmount: 12.5,
    });
    expect(response.body.data[0]).toEqual({
      id: 1,
      number: 2,
      capacity: 4,
      isActive: true,
      totalComandas: 2,
      closedComandas: 1,
      totalClosedAmount: 12.5,
    });
  });

  it("rejects invalid date ranges without querying the database", async () => {
    const response = await authenticatedRequest(app)
      .get("/reports/comandas")
      .query({ startDate: "2026-11-20", endDate: "2026-11-01" });

    expect(response.status).toBe(400);
    expect(prisma.comanda.findMany).not.toHaveBeenCalled();
  });
});

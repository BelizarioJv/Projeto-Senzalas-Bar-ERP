import { Prisma } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { dashboardRouter } from "@/routes/dashboardRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    product: { count: vi.fn(), findMany: vi.fn() },
    sale: { findMany: vi.fn(), aggregate: vi.fn() },
    stockMovement: { findMany: vi.fn(), count: vi.fn() },
  },
}));

const app = createAuthenticatedApp("/dashboard", dashboardRouter);

//Teste de integração para rota /dashboard/sales-trend, que busca dados de vendas dos ultimos 30 dias, incluindo dias sem vendas
describe("dashboard", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 30, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns daily paid sales for the last 30 days, including empty days", async () => {
    vi.mocked(prisma.sale.findMany).mockResolvedValue([
      {
        dateTime: new Date(2026, 10, 2, 10),
        total: new Prisma.Decimal("38.75"),
      },
      {
        dateTime: new Date(2026, 10, 30, 11),
        total: new Prisma.Decimal("12.50"),
      },
    ] as never);

    const response = await authenticatedRequest(app).get(
      "/dashboard/sales-trend",
    );

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(30);
    expect(response.body[0]).toEqual({
      date: "2026-11-01",
      total: 0,
      count: 0,
    });
    expect(response.body[1]).toEqual({
      date: "2026-11-02",
      total: 38.75,
      count: 1,
    });
    expect(response.body[29]).toEqual({
      date: "2026-11-30",
      total: 12.5,
      count: 1,
    });
    expect(prisma.sale.findMany).toHaveBeenCalledWith({
      where: {
        paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
        dateTime: {
          gte: new Date(2026, 10, 1),
          lt: new Date(2026, 11, 1),
        },
      },
      select: { dateTime: true, total: true },
    });
  });
});

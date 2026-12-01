import { RequestHandler } from "express";
import { prisma } from "../database/prisma.js";
import { MetaStockMovementRequestSchema } from "../docs/schemas/MovementStockRequestSchema.js";
import { getStartOfToday, getStartOfMonth } from "../utils/date.js";

function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export class DashboardController {
  //Busca de informaçaoes para mostrar no Dashboard principal , total de produtos , produtos com abaixo do estoque minimo , vendas de hoje e do mes
  index: RequestHandler = async (req, res, next) => {
    try {
      const totalProducts = await prisma.product.count({
        where: {
          status: "ATIVO",
        },
      });

      const products = await prisma.product.findMany({
        select: {
          currentQuantity: true,
          minimumQuantity: true,
        },
      });

      const lowStockProducts = products.filter(
        (product) => product.currentQuantity <= product.minimumQuantity,
      ).length;

      const todaySales = await prisma.sale.aggregate({
        _sum: {
          total: true,
        },
        where: {
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
          dateTime: {
            gte: getStartOfToday(),
          },
        },
      });

      const monthSales = await prisma.sale.aggregate({
        _sum: {
          total: true,
        },
        where: {
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
          dateTime: {
            gte: getStartOfMonth(),
          },
        },
      });

      res.json({
        totalProducts,
        lowStockProducts,
        todaySales: Number(todaySales._sum.total ?? 0),
        monthSales: Number(monthSales._sum.total ?? 0),
      });
    } catch (error) {
      next(error);
    }
  };

  //Buscar dados de vendas dos ultimos 30 dias, incluindo dias sem vendas
  salesTrend: RequestHandler = async (_req, res, next) => {
    try {
      const today = getStartOfToday();
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      const endExclusive = new Date(today);
      endExclusive.setDate(endExclusive.getDate() + 1);

      const sales = await prisma.sale.findMany({
        where: {
          paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
          dateTime: { gte: start, lt: endExclusive },
        },
        select: {
          dateTime: true,
          total: true,
        },
      });

      const salesByDate = new Map<string, { total: number; count: number }>();
      for (const sale of sales) {
        const dateKey = getDateKey(sale.dateTime);
        const dailySales = salesByDate.get(dateKey) ?? { total: 0, count: 0 };
        dailySales.total += Number(sale.total);
        dailySales.count += 1;
        salesByDate.set(dateKey, dailySales);
      }

      const data = Array.from({ length: 30 }, (_, index) => {
        const date = new Date(start);
        date.setDate(start.getDate() + index);
        const dateKey = getDateKey(date);

        return {
          date: dateKey,
          ...(salesByDate.get(dateKey) ?? { total: 0, count: 0 }),
        };
      });

      res.json(data);
    } catch (error) {
      next(error);
    }
  };

  //Buscar dados de movimentaçoes de estoque
  stockMovement: RequestHandler = async (req, res, next) => {
    try {
      const meta = MetaStockMovementRequestSchema.parse(req.query);

      const [movements, total] = await Promise.all([
        prisma.stockMovement.findMany({
          skip: (meta.page - 1) * meta.pageSize,
          take: meta.pageSize,

          include: {
            product: true,
            purchase: true,
            sale: true,
          },

          orderBy: {
            [meta.sortBy]: meta.order,
          },
        }),

        prisma.stockMovement.count(),
      ]);

      res.json({
        data: movements,

        meta: {
          page: meta.page,
          pageSize: meta.pageSize,
          total,
          totalPages: Math.ceil(total / meta.pageSize),
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

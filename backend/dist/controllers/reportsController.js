import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma.js";
import { HttpError } from "../errors/HttpError.js";
import { getReportDateRange } from "../utils/reportDateRange.js";
export class ReportsController {
    /**
     * Relatório de compras (filtro por período)
     * GET /reports/purchases?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
     */
    monthlyPurchasesReport = async (req, res, next) => {
        try {
            const { startDate, endDate } = req.query;
            const { start, endExclusive } = getReportDateRange(startDate, endDate);
            const purchases = await prisma.purchase.findMany({
                where: {
                    createdAt: {
                        gte: start,
                        lt: endExclusive,
                    },
                },
                include: {
                    supplier: {
                        select: { id: true, name: true },
                    },
                    products: {
                        include: {
                            product: { select: { id: true, name: true } },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            });
            const totalAmount = purchases.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
            res.json({
                summary: {
                    totalPurchases: purchases.length,
                    totalAmount,
                },
                data: purchases,
            });
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Relatório de vendas (filtro por período)
     * GET /reports/sales?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
     */
    monthlySalesReport = async (req, res, next) => {
        try {
            const { startDate, endDate } = req.query;
            const { start, endExclusive } = getReportDateRange(startDate, endDate);
            const sales = await prisma.sale.findMany({
                where: {
                    createdAt: {
                        gte: start,
                        lt: endExclusive,
                    },
                    paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
                },
                include: {
                    customer: {
                        select: { id: true, name: true },
                    },
                    products: {
                        include: {
                            product: { select: { id: true, name: true } },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            });
            const totalAmount = sales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
            res.json({
                summary: {
                    totalSales: sales.length,
                    totalAmount,
                },
                data: sales,
            });
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Resumo Financeiro (Comparativo de Entradas x Saídas)
     * GET /reports/financial-summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
     */
    financialSummaryReport = async (req, res, next) => {
        try {
            const { startDate, endDate } = req.query;
            const { start, end, endExclusive } = getReportDateRange(startDate, endDate);
            const dateFilter = {
                gte: start,
                lt: endExclusive,
            };
            const [salesAggregate, purchasesAggregate] = await Promise.all([
                prisma.sale.aggregate({
                    _sum: { total: true },
                    _count: { id: true },
                    where: {
                        createdAt: dateFilter,
                        paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
                    },
                }),
                prisma.purchase.aggregate({
                    _sum: { total: true },
                    _count: { id: true },
                    where: { createdAt: dateFilter },
                }),
            ]);
            const totalRevenue = Number(salesAggregate._sum.total) || 0;
            const totalExpenses = Number(purchasesAggregate._sum.total) || 0;
            const netProfit = totalRevenue - totalExpenses;
            res.json({
                period: { start, end: end || new Date() },
                summary: {
                    salesCount: salesAggregate._count.id,
                    purchasesCount: purchasesAggregate._count.id,
                    totalRevenue,
                    totalExpenses,
                    netProfit,
                },
            });
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Relatório de Posição de Estoque e Alerta de Estoque Baixo
     * GET /reports/inventory
     */
    inventoryReport = async (_req, res, next) => {
        try {
            const products = await prisma.product.findMany({
                select: {
                    id: true,
                    name: true,
                    currentQuantity: true,
                    minimumQuantity: true,
                    salePrice: true,
                },
                orderBy: { name: "asc" },
            });
            const lowStockProducts = products.filter((p) => p.currentQuantity <= (p.minimumQuantity ?? 5));
            const totalInventoryValue = products.reduce((acc, p) => acc + p.currentQuantity * Number(p.salePrice || 0), 0);
            res.json({
                summary: {
                    totalProducts: products.length,
                    lowStockCount: lowStockProducts.length,
                    totalInventoryValue,
                },
                lowStockProducts,
                data: products,
            });
        }
        catch (error) {
            next(error);
        }
    };
    /**
     * Relatório de Produtos Mais Vendidos
     * GET /reports/top-products?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=10
     */
    topProductsReport = async (req, res, next) => {
        try {
            const rawLimit = req.query.limit;
            let limit = 10;
            if (rawLimit !== undefined) {
                if (typeof rawLimit !== "string" ||
                    !/^\d+$/.test(rawLimit) ||
                    Number(rawLimit) < 1 ||
                    Number(rawLimit) > 100) {
                    throw new HttpError(400, "limit deve ser um inteiro entre 1 e 100.");
                }
                limit = Number(rawLimit);
            }
            const { startDate, endDate } = req.query;
            const { start, endExclusive } = getReportDateRange(startDate, endDate);
            const sales = await prisma.sale.findMany({
                where: {
                    createdAt: { gte: start, lt: endExclusive },
                    paymentStatus: { in: ["PAGO", "PAGO_PIX"] },
                },
                select: {
                    products: {
                        select: {
                            productId: true,
                            quantity: true,
                            subtotal: true,
                            product: { select: { name: true } },
                        },
                    },
                },
            });
            const totalsByProduct = new Map();
            for (const sale of sales) {
                for (const item of sale.products) {
                    const totals = totalsByProduct.get(item.productId) ?? {
                        productName: item.product.name,
                        totalQuantitySold: 0,
                        totalRevenue: 0,
                    };
                    totals.totalQuantitySold += item.quantity;
                    totals.totalRevenue += Number(item.subtotal) || 0;
                    totalsByProduct.set(item.productId, totals);
                }
            }
            const data = Array.from(totalsByProduct, ([productId, totals]) => ({
                productId,
                ...totals,
            }))
                .sort((a, b) => b.totalQuantitySold - a.totalQuantitySold ||
                a.productName.localeCompare(b.productName))
                .slice(0, limit);
            res.json({ data });
        }
        catch (error) {
            next(error);
        }
    };
    //Relatorio de Comandas (filtro por período)
    comandasReport = async (req, res, next) => {
        try {
            const { start, end, endExclusive } = getReportDateRange(req.query.startDate, req.query.endDate);
            const comandas = await prisma.comanda.findMany({
                where: { openedAt: { gte: start, lt: endExclusive } },
                include: {
                    barTable: { select: { id: true, number: true } },
                    items: {
                        where: { cancelledAt: null },
                        select: {
                            id: true,
                            productId: true,
                            productName: true,
                            quantity: true,
                            unitPrice: true,
                            subtotal: true,
                            createdAt: true,
                        },
                        orderBy: { createdAt: "asc" },
                    },
                },
                orderBy: { openedAt: "desc" },
            });
            const byTable = new Map();
            let totalClosedAmount = new Prisma.Decimal(0);
            let closedComandas = 0;
            let openComandas = 0;
            let cancelledComandas = 0;
            for (const comanda of comandas) {
                const tableSummary = byTable.get(comanda.barTableId) ?? {
                    barTableId: comanda.barTableId,
                    tableNumber: comanda.barTable.number,
                    totalComandas: 0,
                    closedComandas: 0,
                    totalClosedAmount: new Prisma.Decimal(0),
                };
                tableSummary.totalComandas++;
                if (comanda.status === "FECHADA") {
                    closedComandas++;
                    const amount = new Prisma.Decimal(comanda.total);
                    totalClosedAmount = totalClosedAmount.plus(amount);
                    tableSummary.closedComandas++;
                    tableSummary.totalClosedAmount =
                        tableSummary.totalClosedAmount.plus(amount);
                }
                else if (comanda.status === "ABERTA") {
                    openComandas++;
                }
                else {
                    cancelledComandas++;
                }
                byTable.set(comanda.barTableId, tableSummary);
            }
            res.json({
                period: { start, end },
                summary: {
                    totalComandas: comandas.length,
                    openComandas,
                    closedComandas,
                    cancelledComandas,
                    totalClosedAmount: totalClosedAmount.toNumber(),
                },
                byTable: Array.from(byTable.values())
                    .map((row) => ({
                    ...row,
                    totalClosedAmount: row.totalClosedAmount.toNumber(),
                }))
                    .sort((a, b) => a.tableNumber - b.tableNumber),
                data: comandas,
            });
        }
        catch (error) {
            next(error);
        }
    };
    // Relatório de Mesas (filtro por período)
    tablesReport = async (req, res, next) => {
        try {
            const { start, end, endExclusive } = getReportDateRange(req.query.startDate, req.query.endDate);
            const tables = await prisma.barTable.findMany({
                include: {
                    comandas: {
                        where: { openedAt: { gte: start, lt: endExclusive } },
                        select: { status: true, total: true },
                    },
                },
                orderBy: { number: "asc" },
            });
            const data = tables.map((table) => {
                const closedComandas = table.comandas.filter((comanda) => comanda.status === "FECHADA");
                const totalClosedAmount = closedComandas.reduce((total, comanda) => total.plus(comanda.total), new Prisma.Decimal(0));
                return {
                    id: table.id,
                    number: table.number,
                    capacity: table.capacity,
                    isActive: table.isActive,
                    totalComandas: table.comandas.length,
                    closedComandas: closedComandas.length,
                    totalClosedAmount: totalClosedAmount.toNumber(),
                };
            });
            res.json({
                period: { start, end },
                summary: {
                    totalTables: data.length,
                    usedTables: data.filter((table) => table.totalComandas > 0).length,
                    totalComandas: data.reduce((total, table) => total + table.totalComandas, 0),
                    totalClosedAmount: data.reduce((total, table) => total + table.totalClosedAmount, 0),
                },
                data,
            });
        }
        catch (error) {
            next(error);
        }
    };
}

import { z } from "zod";
export const ReportsPeriodQuerySchema = z.object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export const ReportsTopProductsQuerySchema = ReportsPeriodQuerySchema.extend({
    limit: z.coerce.number().int().min(1).max(100).default(10),
});
// Schema para o relatório de compras, incluindo detalhes do fornecedor e produtos comprados
export const ReportsPurchaseResponseSchema = z.object({
    summary: z.object({
        totalPurchases: z.number().int().nonnegative().openapi({
            description: "Total de compras realizadas no período",
        }),
        totalAmount: z.number().nonnegative().openapi({
            description: "Valor total gasto em compras no período",
        }),
    }),
    data: z.array(z.object({
        id: z.number().int().positive(),
        createdAt: z.string().openapi({
            description: "Data de criação da compra",
        }),
        total: z.union([z.number(), z.string()]).openapi({
            description: "Total gasto na compra",
        }),
        supplier: z.object({
            id: z.number().int().positive().openapi({
                description: "ID do fornecedor",
            }),
            name: z.string().openapi({
                description: "Nome do fornecedor",
            }),
        }),
        products: z.array(z.object({
            product: z.object({
                id: z.number().int().positive().openapi({
                    description: "ID do produto",
                }),
                name: z.string().openapi({
                    description: "Nome do produto",
                }),
            }),
            quantity: z.number().int().positive().openapi({
                description: "Quantidade do produto comprado",
            }),
            price: z.union([z.number(), z.string()]).openapi({
                description: "Preço unitário do produto na compra",
            }),
        })),
    })),
});
// Schema para o relatório de vendas, incluindo detalhes do cliente e produtos vendidos
export const ReportsSalesResponseSchema = z.object({
    summary: z.object({
        totalSales: z.number().int().nonnegative().openapi({
            description: "Total de vendas realizadas no período",
        }),
        totalAmount: z.number().nonnegative().openapi({
            description: "Valor total (R$) faturado nas vendas no período",
        }),
    }),
    data: z.array(z.object({
        id: z.number().int().positive(),
        createdAt: z
            .string()
            .openapi({ description: "Data de criação da venda" }),
        total: z
            .union([z.number(), z.string()])
            .openapi({ description: "Total faturado na venda" }),
        customer: z
            .object({
            id: z
                .number()
                .int()
                .positive()
                .openapi({ description: "ID do cliente" }),
            name: z.string().openapi({ description: "Nome do cliente" }),
        })
            .nullable(),
        products: z.array(z.object({
            product: z.object({
                id: z
                    .number()
                    .int()
                    .positive()
                    .openapi({ description: "ID do produto" }),
                name: z.string().openapi({ description: "Nome do produto" }),
            }),
            quantity: z
                .number()
                .int()
                .positive()
                .openapi({ description: "Quantidade do produto vendido" }),
            price: z
                .union([z.number(), z.string()])
                .openapi({ description: "Preço unitário do produto na venda" }),
        })),
    })),
});
// Schema para o relatório de resumo financeiro, incluindo receita, despesas e lucro líquido
export const ReportsFinancialSummaryResponseSchema = z.object({
    period: z.object({
        start: z
            .string()
            .openapi({ description: "Data de início considerada no cálculo" }),
        end: z
            .string()
            .openapi({ description: "Data de término considerada no cálculo" }),
    }),
    summary: z.object({
        salesCount: z
            .number()
            .int()
            .nonnegative()
            .openapi({ description: "Quantidade total de vendas" }),
        purchasesCount: z
            .number()
            .int()
            .nonnegative()
            .openapi({ description: "Quantidade total de compras" }),
        totalRevenue: z
            .number()
            .nonnegative()
            .openapi({ description: "Receita total gerada pelas vendas" }),
        totalExpenses: z
            .number()
            .nonnegative()
            .openapi({ description: "Despesa total gerada pelas compras" }),
        netProfit: z.number().openapi({
            description: "Lucro líquido (Receitas - Despesas). Pode ser negativo.",
            example: 1540.5,
        }),
    }),
});
export const ReportsTopProductsResponseSchema = z.object({
    data: z.array(z.object({
        productId: z.number().int().positive(),
        productName: z.string(),
        totalQuantitySold: z.number().int().nonnegative(),
        totalRevenue: z.number().nonnegative(),
    })),
});
const ProductInventorySchema = z.object({
    id: z.number().int().positive().openapi({ description: "ID do produto" }),
    name: z.string().openapi({ description: "Nome do produto" }),
    currentQuantity: z
        .number()
        .int()
        .openapi({ description: "Quantidade atual em estoque" }),
    minimumQuantity: z
        .number()
        .int()
        .openapi({ description: "Quantidade mínima de segurança" }),
    salePrice: z
        .union([z.number(), z.string()])
        .openapi({ description: "Preço de venda usado para estimar o valor do estoque" }),
});
// Schema para o relatório de inventário, incluindo produtos com estoque baixo
export const ReportsInventoryResponseSchema = z.object({
    summary: z.object({
        totalProducts: z
            .number()
            .int()
            .nonnegative()
            .openapi({ description: "Total de produtos cadastrados" }),
        lowStockCount: z
            .number()
            .int()
            .nonnegative()
            .openapi({ description: "Quantidade de produtos com estoque crítico" }),
        totalInventoryValue: z
            .number()
            .nonnegative()
            .openapi({ description: "Valor financeiro total estimado do estoque" }),
    }),
    lowStockProducts: z.array(ProductInventorySchema).openapi({
        description: "Lista de produtos cuja quantidade atual é menor ou igual à quantidade mínima",
    }),
    data: z.array(ProductInventorySchema).openapi({
        description: "Lista de todos os produtos do estoque",
    }),
});
const ReportAmountSchema = z.union([z.number(), z.string()]);
const TableComandaReportRowSchema = z.object({
    barTableId: z.number().int().positive(),
    tableNumber: z.number().int().positive(),
    totalComandas: z.number().int().nonnegative(),
    closedComandas: z.number().int().nonnegative(),
    totalClosedAmount: z.number().nonnegative(),
});
const ComandaReportItemSchema = z.object({
    id: z.number().int().positive(),
    productId: z.number().int().positive(),
    productName: z.string(),
    quantity: z.number().int().positive(),
    unitPrice: ReportAmountSchema,
    subtotal: ReportAmountSchema,
    createdAt: z.string(),
});
const ComandaReportEntrySchema = z.object({
    id: z.number().int().positive(),
    status: z.enum(["ABERTA", "FECHADA", "CANCELADA"]),
    total: ReportAmountSchema,
    openedAt: z.string(),
    closedAt: z.string().nullable(),
    barTable: z.object({
        id: z.number().int().positive(),
        number: z.number().int().positive(),
    }),
    items: ComandaReportItemSchema.array(),
});
export const ReportsComandaResponseSchema = z.object({
    period: z.object({ start: z.string(), end: z.string() }),
    summary: z.object({
        totalComandas: z.number().int().nonnegative(),
        openComandas: z.number().int().nonnegative(),
        closedComandas: z.number().int().nonnegative(),
        cancelledComandas: z.number().int().nonnegative(),
        totalClosedAmount: z.number().nonnegative(),
    }),
    byTable: TableComandaReportRowSchema.array(),
    data: ComandaReportEntrySchema.array(),
});
const TableReportRowSchema = z.object({
    id: z.number().int().positive(),
    number: z.number().int().positive(),
    capacity: z.number().int().positive(),
    isActive: z.boolean(),
    totalComandas: z.number().int().nonnegative(),
    closedComandas: z.number().int().nonnegative(),
    totalClosedAmount: z.number().nonnegative(),
});
export const ReportsTableResponseSchema = z.object({
    period: z.object({ start: z.string(), end: z.string() }),
    summary: z.object({
        totalTables: z.number().int().nonnegative(),
        usedTables: z.number().int().nonnegative(),
        totalComandas: z.number().int().nonnegative(),
        totalClosedAmount: z.number().nonnegative(),
    }),
    data: TableReportRowSchema.array(),
});

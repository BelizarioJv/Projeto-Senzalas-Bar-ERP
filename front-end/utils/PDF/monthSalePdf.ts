import { monthlySalesReportResponse } from "@/types/report";
import { formatReportCurrency, formatReportDate } from "@/utils/reportFormat";
import { generateReportPDF } from "@/utils/PDF/reportPdf";

export function generateSalesReportPDF(report: monthlySalesReportResponse) {
  generateReportPDF({
    title: "Relatório de Vendas",
    filename: "relatorio-vendas.pdf",
    summary: `Vendas: ${report.summary.totalSales} | Faturamento: ${formatReportCurrency(report.summary.totalAmount)}`,
    headers: ["Data", "Cliente", "Total"],
    rows: report.data.map((sale) => [
      formatReportDate(sale.createdAt),
      sale.customer?.name ?? "Cliente não identificado",
      formatReportCurrency(sale.total),
    ]),
  });
}

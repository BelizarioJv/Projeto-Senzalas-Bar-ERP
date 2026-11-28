"use client";

import { Download, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useGetInventoryReport } from "@/hooks/reports/inventoryReport";
import { generateReportPDF } from "@/utils/PDF/reportPdf";
import { formatReportCurrency } from "@/utils/reportFormat";

export default function InventoryReportPage() {
  const reportQuery = useGetInventoryReport();

  const handleExportReport = () => {
    const report = reportQuery.data;
    if (!report) return;

    generateReportPDF({
      title: "Relatório de Inventário",
      filename: "relatorio-inventario.pdf",
      summary: `Produtos: ${report.summary.totalProducts} | Estoque baixo: ${report.summary.lowStockCount} | Valor estimado: ${formatReportCurrency(report.summary.totalInventoryValue)}`,
      orientation: "landscape",
      headers: ["Produto", "Quantidade", "Mínimo", "Preço de venda"],
      rows: report.data.map((product) => [
        product.name,
        String(product.currentQuantity),
        String(product.minimumQuantity),
        formatReportCurrency(product.salePrice),
      ]),
    });
  };

  return (
    <div className="min-h-screen space-y-8 bg-background p-6">
      <header className="flex items-center justify-center gap-4">
        <h1 className="text-4xl font-extrabold text-accent">
          Relatório de Inventário
        </h1>
        <ScrollText size={42} />
      </header>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-muted-foreground">
          Consulte a posição atual do estoque e os produtos em nível crítico.
        </p>
        <div className="flex gap-3">
          <Button
            type="button"
            disabled={reportQuery.isFetching}
            onClick={() => {
              void reportQuery.refetch();
            }}>
            {reportQuery.isFetching ? "Buscando..." : "Gerar Relatório"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!reportQuery.data || reportQuery.isFetching || reportQuery.isError}
            onClick={handleExportReport}>
            <Download />
            Exportar PDF
          </Button>
        </div>
      </Card>

      {reportQuery.error && (
        <p className="text-sm text-red-600" role="alert">
          {reportQuery.error.message}
        </p>
      )}

      {reportQuery.data && !reportQuery.isError && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <p className="text-muted-foreground">Produtos cadastrados</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.totalProducts}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Estoque baixo</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.lowStockCount}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Valor estimado</p>
              <p className="text-2xl font-semibold">
                {formatReportCurrency(
                  reportQuery.data.summary.totalInventoryValue,
                )}
              </p>
            </Card>
          </div>

          <Card className="overflow-x-auto p-6">
            <h2 className="mb-4 text-xl font-semibold">Produtos com estoque baixo</h2>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">Produto</th>
                  <th className="p-2">Quantidade atual</th>
                  <th className="p-2">Quantidade mínima</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.lowStockProducts.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="p-2">{product.name}</td>
                    <td className="p-2">{product.currentQuantity}</td>
                    <td className="p-2">{product.minimumQuantity}</td>
                  </tr>
                ))}
                {reportQuery.data.lowStockProducts.length === 0 && (
                  <tr>
                    <td className="p-4 text-center" colSpan={3}>
                      Nenhum produto está com estoque baixo.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>

          <Card className="overflow-x-auto p-6">
            <h2 className="mb-4 text-xl font-semibold">Posição de estoque</h2>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">Produto</th>
                  <th className="p-2">Quantidade atual</th>
                  <th className="p-2">Quantidade mínima</th>
                  <th className="p-2">Preço de venda</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.data.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="p-2">{product.name}</td>
                    <td className="p-2">{product.currentQuantity}</td>
                    <td className="p-2">{product.minimumQuantity}</td>
                    <td className="p-2">
                      {formatReportCurrency(product.salePrice)}
                    </td>
                  </tr>
                ))}
                {reportQuery.data.data.length === 0 && (
                  <tr>
                    <td className="p-4 text-center" colSpan={4}>
                      Nenhum produto cadastrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

"use client";

import { ScrollText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ReportPeriodFilter } from "@/components/reports/ReportPeriodFilter";
import { useGetComandaReport } from "@/hooks/reports/comandaReport";
import { useReportPeriod } from "@/hooks/reports/useReportPeriod";
import { formatReportCurrency, formatReportDate } from "@/utils/reportFormat";
import { generateReportPDF } from "@/utils/PDF/reportPdf";

export default function ComandasReportPage() {
  const { period, isValid, setStartDate, setEndDate } = useReportPeriod();
  const reportQuery = useGetComandaReport(period);

  const handleExportReport = () => {
    const report = reportQuery.data;
    if (report) {
      generateReportPDF({
        title: "Relatório de Comandas",
        filename: "relatorio-comandas.pdf",
        summary: `Período: ${report.period.start} a ${report.period.end} | Total fechado: ${formatReportCurrency(report.summary.totalClosedAmount)}`,
        orientation: "landscape",
        headers: ["Comanda", "Mesa", "Abertura", "Status", "Itens ativos", "Total"],
        rows: report.data.map((comanda) => [
          `#${comanda.id}`,
          String(comanda.barTable.number),
          formatReportDate(comanda.openedAt),
          comanda.status,
          comanda.items.length === 0
            ? "—"
            : comanda.items
                .map((item) => `${item.quantity} x ${item.productName}`)
                .join(", "),
          formatReportCurrency(comanda.total),
        ]),
      });
    }
  };

  return (
    <div className="min-h-screen space-y-8 bg-background p-6">
      <header className="flex items-center justify-center gap-4">
        <h1 className="text-4xl font-extrabold text-accent">
          Relatório de Comandas
        </h1>
        <ScrollText size={42} />
      </header>

      <ReportPeriodFilter
        period={period}
        isValid={isValid}
        isFetching={reportQuery.isFetching}
        error={reportQuery.error?.message}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onGenerate={() => {
          void reportQuery.refetch();
        }}
        onExport={handleExportReport}
        canExport={Boolean(reportQuery.data) && !reportQuery.isError}
      />

      {reportQuery.data && !reportQuery.isError && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Card className="p-5">
              <p className="text-muted-foreground">Comandas no período</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.totalComandas}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Abertas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.openComandas}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Fechadas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.closedComandas}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Canceladas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.cancelledComandas}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Total fechado</p>
              <p className="text-2xl font-semibold">
                {formatReportCurrency(
                  reportQuery.data.summary.totalClosedAmount,
                )}
              </p>
            </Card>
          </div>

          <Card className="overflow-x-auto p-6">
            <h2 className="mb-4 text-xl font-semibold">Comandas</h2>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">Comanda</th>
                  <th className="p-2">Mesa</th>
                  <th className="p-2">Abertura</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Itens ativos</th>
                  <th className="p-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.data.map((comanda) => (
                  <tr key={comanda.id} className="border-b align-top">
                    <td className="p-2">#{comanda.id}</td>
                    <td className="p-2">{comanda.barTable.number}</td>
                    <td className="p-2">
                      {formatReportDate(comanda.openedAt)}
                    </td>
                    <td className="p-2">{comanda.status}</td>
                    <td className="p-2">
                      {comanda.items.length === 0
                        ? "—"
                        : comanda.items
                            .map(
                              (item) =>
                                `${item.quantity} × ${item.productName}`,
                            )
                            .join(", ")}
                    </td>
                    <td className="p-2">
                      {formatReportCurrency(comanda.total)}
                    </td>
                  </tr>
                ))}
                {reportQuery.data.data.length === 0 && (
                  <tr>
                    <td className="p-4 text-center" colSpan={6}>
                      Nenhuma comanda encontrada nesse período.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>

          <Card className="overflow-x-auto p-6">
            <h2 className="mb-4 text-xl font-semibold">Resumo por mesa</h2>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">Mesa</th>
                  <th className="p-2">Comandas</th>
                  <th className="p-2">Fechadas</th>
                  <th className="p-2">Total fechado</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.byTable.map((table) => (
                  <tr key={table.barTableId} className="border-b">
                    <td className="p-2">{table.tableNumber}</td>
                    <td className="p-2">{table.totalComandas}</td>
                    <td className="p-2">{table.closedComandas}</td>
                    <td className="p-2">
                      {formatReportCurrency(table.totalClosedAmount)}
                    </td>
                  </tr>
                ))}
                {reportQuery.data.byTable.length === 0 && (
                  <tr>
                    <td className="p-4 text-center" colSpan={4}>
                      Sem dados por mesa para o período.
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

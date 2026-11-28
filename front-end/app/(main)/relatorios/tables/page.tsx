"use client";

import { ScrollText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ReportPeriodFilter } from "@/components/reports/ReportPeriodFilter";
import { useGetTableReport } from "@/hooks/reports/tableReport";
import { useReportPeriod } from "@/hooks/reports/useReportPeriod";
import { formatReportCurrency } from "@/utils/reportFormat";
import { generateReportPDF } from "@/utils/PDF/reportPdf";

export default function TablesReportPage() {
  const { period, isValid, setStartDate, setEndDate } = useReportPeriod();
  const reportQuery = useGetTableReport(period);

  const handleExportReport = () => {
    const report = reportQuery.data;
    if (report) {
      generateReportPDF({
        title: "Relatório por Mesa",
        filename: "relatorio-mesas.pdf",
        summary: `Período: ${report.period.start} a ${report.period.end} | Total fechado: ${formatReportCurrency(report.summary.totalClosedAmount)}`,
        orientation: "landscape",
        headers: ["Mesa", "Capacidade", "Ativa", "Comandas", "Fechadas", "Total fechado"],
        rows: report.data.map((table) => [
          String(table.number),
          String(table.capacity),
          table.isActive ? "Sim" : "Não",
          String(table.totalComandas),
          String(table.closedComandas),
          formatReportCurrency(table.totalClosedAmount),
        ]),
      });
    }
  };

  return (
    <div className="min-h-screen space-y-8 bg-background p-6">
      <header className="flex items-center justify-center gap-4">
        <h1 className="text-4xl font-extrabold text-accent">
          Relatório por Mesa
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
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <p className="text-muted-foreground">Mesas cadastradas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.totalTables}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Mesas utilizadas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.usedTables}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-muted-foreground">Comandas</p>
              <p className="text-2xl font-semibold">
                {reportQuery.data.summary.totalComandas}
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
            <h2 className="mb-4 text-xl font-semibold">Mesas no período</h2>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b">
                  <th className="p-2">Mesa</th>
                  <th className="p-2">Capacidade</th>
                  <th className="p-2">Ativa</th>
                  <th className="p-2">Comandas</th>
                  <th className="p-2">Fechadas</th>
                  <th className="p-2">Total fechado</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.data.map((table) => (
                  <tr key={table.id} className="border-b">
                    <td className="p-2">{table.number}</td>
                    <td className="p-2">{table.capacity}</td>
                    <td className="p-2">{table.isActive ? "Sim" : "Não"}</td>
                    <td className="p-2">{table.totalComandas}</td>
                    <td className="p-2">{table.closedComandas}</td>
                    <td className="p-2">
                      {formatReportCurrency(table.totalClosedAmount)}
                    </td>
                  </tr>
                ))}
                {reportQuery.data.data.length === 0 && (
                  <tr>
                    <td className="p-4 text-center" colSpan={6}>
                      Nenhuma mesa cadastrada.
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

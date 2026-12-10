"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useDashboardTopProducts } from "@/hooks/dashboard/useDashboardTopProducts";
import { useSalesTrend } from "@/hooks/dashboard/useSalesTrend";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatChartDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
}

const tooltipStyle = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  color: "var(--popover-foreground)",
};

//Componente de graficos do dashboard, incluindo grafico de faturamento por dia e grafico de produtos mais vendidos
export function DashboardCharts() {
  const salesTrendQuery = useSalesTrend();
  const topProductsQuery = useDashboardTopProducts();
  const salesTrend = salesTrendQuery.data ?? [];
  const topProducts = topProductsQuery.data?.data ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Faturamento por dia</CardTitle>
          <CardDescription>Vendas pagas nos últimos 30 dias</CardDescription>
        </CardHeader>
        <CardContent>
          {salesTrendQuery.isPending ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              Carregando faturamento...
            </div>
          ) : salesTrendQuery.isError ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-destructive">
              Não foi possível carregar o faturamento.
            </div>
          ) : !salesTrend.some((day) => day.count > 0) ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              Nenhuma venda paga nos últimos 30 dias.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={salesTrend}
                accessibilityLayer
                margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient
                    id="salesTrendFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatChartDate}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={24}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  tickFormatter={(value: number) =>
                    compactCurrencyFormatter.format(value)
                  }
                  tickLine={false}
                  axisLine={false}
                  width={72}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(label) => formatChartDate(String(label))}
                  formatter={(value) => [
                    currencyFormatter.format(Number(value)),
                    "Faturamento",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#salesTrendFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Produtos mais vendidos</CardTitle>
          <CardDescription>
            Cinco produtos com mais unidades vendidas neste mês
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topProductsQuery.isPending ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              Carregando produtos...
            </div>
          ) : topProductsQuery.isError ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-destructive">
              Não foi possível carregar os produtos mais vendidos.
            </div>
          ) : topProducts.length === 0 ? (
            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
              Nenhum produto vendido neste mês.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={topProducts}
                accessibilityLayer
                layout="vertical"
                margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="productName"
                  width={112}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`${Number(value)} un.`, "Vendidas"]}
                />
                <Bar
                  dataKey="totalQuantitySold"
                  name="Unidades vendidas"
                  fill="var(--chart-1)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { getSalesTrend } from "@/services/dashboard.service";

//Hook para buscar dados de vendas dos ultimos 30 dias, incluindo dias sem vendas
export function useSalesTrend() {
  return useQuery({
    queryKey: ["dashboard", "sales-trend"],
    queryFn: getSalesTrend,
    staleTime: 5 * 60 * 1000,
  });
}

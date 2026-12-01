"use client";

import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/report.service";

function formatDateParam(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

//Hook para buscar os 5 produtos mais vendidos no mes atual
export function useDashboardTopProducts() {
  const today = new Date();
  const startDate = formatDateParam(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const endDate = formatDateParam(today);

  return useQuery({
    queryKey: ["dashboard", "top-products", startDate, endDate],
    queryFn: () =>
      reportService.getTopSellingProductsReport({
        startDate,
        endDate,
        limit: 5,
      }),
    staleTime: 5 * 60 * 1000,
  });
}

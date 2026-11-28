import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/report.service";
import { filtersReportRequest } from "@/types/report";

export const useGetComandaReport = (filters: filtersReportRequest) => {
  return useQuery({
    queryKey: ["comandaReport", filters],
    queryFn: () => reportService.getComandaReport(filters),
    enabled: false,
  });
};

import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/report.service";
import { filtersReportRequest } from "@/types/report";

export const useGetTableReport = (filters: filtersReportRequest) => {
  return useQuery({
    queryKey: ["tableReport", filters],
    queryFn: () => reportService.getTableReport(filters),
    enabled: false,
  });
};

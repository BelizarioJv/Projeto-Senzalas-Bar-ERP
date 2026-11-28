import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/report.service";

export const useGetInventoryReport = () => {
  return useQuery({
    queryKey: ["inventoryReport"],
    queryFn: () => reportService.getInventoryReport(),
    enabled: false,
  });
};

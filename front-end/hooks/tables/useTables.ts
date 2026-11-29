import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createTable, getTables, updateTable } from "@/services/table.service";
import { CreateTableInput, UpdateTableInput } from "@/types/table";

const tablesQueryKey = ["tables"];

//Hooks para consumir a API de Mesas do back-end e gerenciar o cache de dados com React Query
export function useTables() {
  const queryClient = useQueryClient();

  const tablesQuery = useQuery({
    queryKey: tablesQueryKey,
    queryFn: getTables,
  });

  const createTableMutation = useMutation({
    mutationFn: (input: CreateTableInput) => createTable(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: tablesQueryKey });
      toast.success("Mesa cadastrada.");
    },
    onError: (error) => toast.error(error.message),
  });

  const updateTableMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateTableInput }) =>
      updateTable(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tablesQueryKey }),
        queryClient.invalidateQueries({ queryKey: ["tableReport"] }),
      ]);
      toast.success("Mesa atualizada.");
    },
    onError: (error) => toast.error(error.message),
  });

  return { tablesQuery, createTableMutation, updateTableMutation };
}

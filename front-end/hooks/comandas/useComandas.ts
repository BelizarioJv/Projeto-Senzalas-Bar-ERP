import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  addComandaItem,
  cancelComanda,
  closeComanda,
  getComanda,
  getComandas,
  openComanda,
  removeComandaItem,
} from "@/services/comanda.service";
import {
  AddComandaItemInput,
  ComandaFilters,
  OpenComandaInput,
} from "@/types/comanda";

//Hooks para consumir a API de Comandas do back-end e gerenciar o cache de dados com React Query
function invalidateComandaQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  id?: number,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["comandas"] }),
    queryClient.invalidateQueries({ queryKey: ["tables"] }),
    queryClient.invalidateQueries({ queryKey: ["tableReport"] }),
    queryClient.invalidateQueries({ queryKey: ["comandaReport"] }),
    ...(id
      ? [queryClient.invalidateQueries({ queryKey: ["comanda", id] })]
      : []),
  ]);
}

export function useComandas(filters: ComandaFilters = {}) {
  const comandasQuery = useQuery({
    queryKey: ["comandas", filters],
    queryFn: () => getComandas(filters),
  });

  return { comandasQuery };
}

export function useComanda(id: number) {
  const comandaQuery = useQuery({
    queryKey: ["comanda", id],
    queryFn: () => getComanda(id),
    enabled: Number.isInteger(id) && id > 0,
  });

  return { comandaQuery };
}

export function useComandaActions(id?: number) {
  const queryClient = useQueryClient();

  const invalidate = () => invalidateComandaQueries(queryClient, id);

  const openComandaMutation = useMutation({
    mutationFn: (input: OpenComandaInput) => openComanda(input),
    onSuccess: async () => {
      await invalidate();
      toast.success("Comanda aberta.");
    },
    onError: (error) => toast.error(error.message),
  });

  const addItemMutation = useMutation({
    mutationFn: ({
      comandaId,
      input,
    }: {
      comandaId: number;
      input: AddComandaItemInput;
    }) => addComandaItem(comandaId, input),
    onSuccess: async () => {
      await invalidate();
      toast.success("Item adicionado à comanda.");
    },
    onError: (error) => toast.error(error.message),
  });

  const removeItemMutation = useMutation({
    mutationFn: ({
      comandaId,
      itemId,
    }: {
      comandaId: number;
      itemId: number;
    }) => removeComandaItem(comandaId, itemId),
    onSuccess: async () => {
      await invalidate();
      toast.success("Item removido e estoque atualizado.");
    },
    onError: (error) => toast.error(error.message),
  });

  const closeComandaMutation = useMutation({
    mutationFn: closeComanda,
    onSuccess: async () => {
      await invalidate();
      toast.success("Comanda fechada.");
    },
    onError: (error) => toast.error(error.message),
  });

  const cancelComandaMutation = useMutation({
    mutationFn: cancelComanda,
    onSuccess: async () => {
      await invalidate();
      toast.success("Comanda cancelada e estoque devolvido.");
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    openComandaMutation,
    addItemMutation,
    removeItemMutation,
    closeComandaMutation,
    cancelComandaMutation,
  };
}

import { api } from "@/services/api";
import { handleAxiosError } from "@/utils/handleAxiosError";
import {
  AddComandaItemInput,
  Comanda,
  ComandaFilters,
  ComandaListResponse,
  OpenComandaInput,
} from "@/types/comanda";

//Funçoes para consumir a API de Comandas do back-end
export async function getComandas(
  filters: ComandaFilters = {},
): Promise<ComandaListResponse> {
  try {
    const response = await api.get<ComandaListResponse>("/comandas", {
      params: filters,
    });
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function getComanda(id: number): Promise<Comanda> {
  try {
    const response = await api.get<Comanda>(`/comandas/${id}`);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function openComanda(input: OpenComandaInput): Promise<Comanda> {
  try {
    const response = await api.post<Comanda>("/comandas", input);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function addComandaItem(
  id: number,
  input: AddComandaItemInput,
): Promise<Comanda> {
  try {
    const response = await api.post<Comanda>(`/comandas/${id}/items`, input);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function removeComandaItem(
  id: number,
  itemId: number,
): Promise<Comanda> {
  try {
    const response = await api.delete<Comanda>(
      `/comandas/${id}/items/${itemId}`,
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function closeComanda(id: number): Promise<Comanda> {
  try {
    const response = await api.post<Comanda>(`/comandas/${id}/close`);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function cancelComanda(id: number): Promise<Comanda> {
  try {
    const response = await api.post<Comanda>(`/comandas/${id}/cancel`);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

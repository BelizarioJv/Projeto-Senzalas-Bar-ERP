import { api } from "@/services/api";
import { handleAxiosError } from "@/utils/handleAxiosError";
import {
  BarTable,
  CreateTableInput,
  TableListResponse,
  UpdateTableInput,
} from "@/types/table";

//Funçoes para consumir a API de Mesas do back-end
export async function getTables(): Promise<TableListResponse> {
  try {
    const response = await api.get<TableListResponse>("/tables");
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function createTable(input: CreateTableInput): Promise<BarTable> {
  try {
    const response = await api.post<BarTable>("/tables", input);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function updateTable(
  id: number,
  input: UpdateTableInput,
): Promise<BarTable> {
  try {
    const response = await api.patch<BarTable>(`/tables/${id}`, input);
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

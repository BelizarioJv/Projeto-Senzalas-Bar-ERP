export type ComandaStatus = "ABERTA" | "FECHADA" | "CANCELADA";
export type ComandaAmount = number | string;

//Inerface para a entidade Comanda do banco de dados
export interface ComandaItem {
  id: number;
  comandaId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: ComandaAmount;
  subtotal: ComandaAmount;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comanda {
  id: number;
  barTableId: number;
  status: ComandaStatus;
  total: ComandaAmount;
  openedAt: string;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  barTable: {
    id: number;
    number: number;
    capacity: number;
  };
  items: ComandaItem[];
}

export interface ComandaListResponse {
  data: Comanda[];
}

export interface ComandaFilters {
  barTableId?: number;
  status?: ComandaStatus;
}

export interface OpenComandaInput {
  barTableId: number;
}

export interface AddComandaItemInput {
  productId: number;
  quantity: number;
}

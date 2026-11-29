//Inerface para a entidade Table do banco de dados
export interface BarTable {
  id: number;
  number: number;
  capacity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TableListResponse {
  data: BarTable[];
}

export interface CreateTableInput {
  number: number;
  capacity: number;
}

export type UpdateTableInput = Partial<CreateTableInput> & {
  isActive?: boolean;
};

//Tipagem dos dados de Dashboard
export interface DashboardData {
  totalProducts: number;
  lowStockProducts: number;
  todaySales: number;
  monthSales: number;
}

//Tipagem dos dados de vendas dos ultimos 30 dias, incluindo dias sem vendas
export interface SalesTrendPoint {
  date: string;
  total: number;
  count: number;
}
//Tipagem dos dados de movimentações de estoque
export interface StockMovement {
  id: number;
  movementType: "ENTRADA" | "SAIDA" | "AJUSTE";
  quantity: number;
  observations?: string | null;

  productId: number;
  purchaseId?: number | null;
  saleId?: number | null;

  createdAt: string;

  product: {
    id: number;
    name: string;
    category: string;
  };

  purchase?: {
    id: number;
    total: number;
    date: string;
  } | null;

  sale?: {
    id: number;
    total: number;
    dateTime: string;
  } | null;
}

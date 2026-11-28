export type ReportNumeric = number | string;

export interface ReportPeriod {
  startDate: string;
  endDate: string;
}

export type filtersReportRequest = Partial<ReportPeriod>;

export interface monthlyPurchasesReportResponse {
  summary: {
    totalPurchases: number;
    totalAmount: number;
  };
  data: {
    id: number;
    createdAt: string;
    total: ReportNumeric;
    supplier: {
      id: number;
      name: string;
    };
    products: {
      product: {
        id: number;
        name: string;
      };
      quantity: number;
      price: ReportNumeric;
    }[];
  }[];
}

export interface monthlySalesReportResponse {
  summary: {
    totalSales: number;
    totalAmount: number;
  };
  data: {
    id: number;
    createdAt: string;
    total: ReportNumeric;
    customer: {
      id: number;
      name: string;
    } | null;
    products: {
      product: {
        id: number;
        name: string;
      };
      quantity: number;
      price: ReportNumeric;
    }[];
  }[];
}

export interface financialReportResponse {
  period: {
    start: string;
    end: string;
  };
  summary: {
    salesCount: number;
    purchasesCount: number;
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
  };
}

export interface topSellingProductsReportRequest extends ReportPeriod {
  limit: number;
}

export interface topSellingProductsReportResponse {
  data: {
    productId: number;
    productName: string;
    totalQuantitySold: number;
    totalRevenue: number;
  }[];
}

export interface comandaReportResponse {
  period: {
    start: string;
    end: string;
  };
  summary: {
    totalComandas: number;
    openComandas: number;
    closedComandas: number;
    cancelledComandas: number;
    totalClosedAmount: number;
  };
  byTable: {
    barTableId: number;
    tableNumber: number;
    totalComandas: number;
    closedComandas: number;
    totalClosedAmount: number;
  }[];
  data: {
    id: number;
    status: "ABERTA" | "FECHADA" | "CANCELADA";
    total: ReportNumeric;
    openedAt: string;
    closedAt: string | null;
    barTable: {
      id: number;
      number: number;
    };
    items: {
      id: number;
      productId: number;
      productName: string;
      quantity: number;
      unitPrice: ReportNumeric;
      subtotal: ReportNumeric;
      createdAt: string;
    }[];
  }[];
}

export interface tableReportResponse {
  period: {
    start: string;
    end: string;
  };
  summary: {
    totalTables: number;
    usedTables: number;
    totalComandas: number;
    totalClosedAmount: number;
  };
  data: {
    id: number;
    number: number;
    capacity: number;
    isActive: boolean;
    totalComandas: number;
    closedComandas: number;
    totalClosedAmount: number;
  }[];
}

export interface inventoryReportProduct {
  id: number;
  name: string;
  currentQuantity: number;
  minimumQuantity: number;
  salePrice: ReportNumeric;
}

export interface inventoryReportResponse {
  summary: {
    totalProducts: number;
    lowStockCount: number;
    totalInventoryValue: number;
  };
  lowStockProducts: inventoryReportProduct[];
  data: inventoryReportProduct[];
}

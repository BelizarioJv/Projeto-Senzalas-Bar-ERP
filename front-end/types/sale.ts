import { ProductData } from "./product";

export interface SaleData {
  id: number;
  dateTime: Date;
  total: number | string;
  payment: "DINHEIRO" | "PIX" | "CARTAO_CREDITO" | "CARTAO_DEBITO" | "FIADO";
  paymentStatus: "PENDENTE" | "PAGO" | "PAGO_PIX" | "CANCELADO";
  discountPercent: number;
  discountValue: number;
  observation: string;
  products: SaleProductData[];
  createdAt: string;
  updatedAt: string;
  user: {
    id: number;
    name: string;
  } | null;
  customer: {
    id: number;
    name: string;
  } | null;
}

export interface SaleProductData {
  id: number;
  quantity: number;
  price: number | string;
  subtotal: number | string;
  product: ProductData;
}

export interface SaleProductForm {
  productId: number;
  quantity: number;
}

export interface SaleFormData {
  customerId?: number | null;
  payment: "DINHEIRO" | "PIX" | "CARTAO_CREDITO" | "CARTAO_DEBITO" | "FIADO";
  discountPercent: number;
  observation?: string;
  pixPayerEmail?: string;
  products: SaleProductForm[];
}

export interface PixPaymentData {
  paymentId: string | null;
  status: string | null;
  qrCode: string | null;
  qrCodeBase64: string | null;
  ticketUrl: string | null;
}

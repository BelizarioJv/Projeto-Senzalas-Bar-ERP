import { api } from "./api";
import { PixPaymentData } from "@/types/sale";
import { handleAxiosError } from "@/utils/handleAxiosError";

export async function createPixPayment(
  saleId: number,
  payerEmail: string,
): Promise<PixPaymentData> {
  try {
    const response = await api.post<PixPaymentData>("/payments/pix", {
      saleId,
      payerEmail,
    });
    return response.data;
  } catch (error) {
    handleAxiosError(error);
  }
}

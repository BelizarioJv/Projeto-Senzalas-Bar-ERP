import { z } from "zod";

///Schema para validação do corpo da requisição de criação de pagamento Pix
export const createPixPaymentSchema = z.object({
  saleId: z.number().int().positive(),
  payerEmail: z.string().email(),
});

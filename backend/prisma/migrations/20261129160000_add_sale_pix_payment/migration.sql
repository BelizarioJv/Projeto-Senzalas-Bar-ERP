CREATE TYPE "SalePaymentStatus" AS ENUM ('PENDENTE', 'PAGO', 'PAGO_PIX', 'CANCELADO');

ALTER TABLE "Sale"
ADD COLUMN "paymentStatus" "SalePaymentStatus" NOT NULL DEFAULT 'PAGO',
ADD COLUMN "mercadoPagoPaymentId" TEXT;

CREATE UNIQUE INDEX "Sale_mercadoPagoPaymentId_key" ON "Sale"("mercadoPagoPaymentId");

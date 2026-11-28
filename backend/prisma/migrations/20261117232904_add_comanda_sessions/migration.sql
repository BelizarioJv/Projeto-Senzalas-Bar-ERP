-- CreateEnum
CREATE TYPE "ComandaStatus" AS ENUM ('ABERTA', 'FECHADA', 'CANCELADA');

-- CreateTable
CREATE TABLE "Comanda" (
    "id" SERIAL NOT NULL,
    "barTableId" INTEGER NOT NULL,
    "status" "ComandaStatus" NOT NULL DEFAULT 'ABERTA',
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Comanda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Comanda_barTableId_status_idx" ON "Comanda"("barTableId", "status");

-- AddForeignKey
ALTER TABLE "Comanda" ADD CONSTRAINT "Comanda_barTableId_fkey" FOREIGN KEY ("barTableId") REFERENCES "RestaurantTable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

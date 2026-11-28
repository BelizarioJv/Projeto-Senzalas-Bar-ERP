-- AlterTable
ALTER TABLE "ComandaItem" ADD COLUMN     "cancelledAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "StockMovement" ADD COLUMN     "comandaId" INTEGER,
ADD COLUMN     "comandaItemId" INTEGER;

-- CreateIndex
CREATE INDEX "StockMovement_comandaId_idx" ON "StockMovement"("comandaId");

-- CreateIndex
CREATE INDEX "StockMovement_comandaItemId_idx" ON "StockMovement"("comandaItemId");

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_comandaItemId_fkey" FOREIGN KEY ("comandaItemId") REFERENCES "ComandaItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

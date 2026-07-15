-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "city" TEXT,
ADD COLUMN     "lat" DOUBLE PRECISION,
ADD COLUMN     "lng" DOUBLE PRECISION,
ADD COLUMN     "price" INTEGER,
ADD COLUMN     "simulated" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "Order_simulated_createdAt_idx" ON "Order"("simulated", "createdAt");

-- CreateIndex
CREATE INDEX "Order_city_idx" ON "Order"("city");

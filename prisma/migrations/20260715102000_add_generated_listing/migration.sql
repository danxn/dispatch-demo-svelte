-- CreateTable
CREATE TABLE "GeneratedListing" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "marketplace" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "bullets" JSONB NOT NULL,
    "description" TEXT NOT NULL,
    "keywords" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeneratedListing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GeneratedListing_productId_idx" ON "GeneratedListing"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedListing_productId_marketplace_key" ON "GeneratedListing"("productId", "marketplace");

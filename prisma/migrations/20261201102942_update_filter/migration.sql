-- DropIndex
DROP INDEX "BuyNowClick_shop_productId_createdAt_idx";

-- CreateIndex
CREATE INDEX "BuyNowClick_shop_variantId_createdAt_idx" ON "BuyNowClick"("shop", "variantId", "createdAt");

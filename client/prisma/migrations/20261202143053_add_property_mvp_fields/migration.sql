-- CreateEnum
CREATE TYPE "PropertyOperation" AS ENUM ('SALE', 'RENT');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('MXN', 'USD');

-- DropForeignKey
ALTER TABLE "refresh_tokens" DROP CONSTRAINT "fk_refresh_tokens_tenant";

-- DropForeignKey
ALTER TABLE "refresh_tokens" DROP CONSTRAINT "fk_refresh_tokens_user";

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "area_sqm" DECIMAL(10,2),
ADD COLUMN     "bathrooms" DECIMAL(3,1),
ADD COLUMN     "bedrooms" INTEGER,
ADD COLUMN     "currency" "Currency" NOT NULL DEFAULT 'MXN',
ADD COLUMN     "metadata" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "operation" "PropertyOperation" NOT NULL DEFAULT 'SALE',
ADD COLUMN     "parking" INTEGER,
ALTER COLUMN "price" SET DATA TYPE DECIMAL(12,2),
ALTER COLUMN "commission" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "refresh_tokens" ALTER COLUMN "expires_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "revoked_at" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idx_refresh_tokens_expires_at" RENAME TO "refresh_tokens_expires_at_idx";

-- RenameIndex
ALTER INDEX "idx_refresh_tokens_user_tenant" RENAME TO "refresh_tokens_user_id_tenant_id_idx";


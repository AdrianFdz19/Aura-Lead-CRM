-- DropIndex
DROP INDEX "leads_wa_id_key";

-- AlterTable
ALTER TABLE "messages" ADD COLUMN     "is_read_by_agent" BOOLEAN NOT NULL DEFAULT false;


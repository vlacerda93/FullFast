-- AlterTable
ALTER TABLE "users"
ADD COLUMN     "avatar_url" TEXT,
ADD COLUMN     "github_id" TEXT,
ADD COLUMN     "github_username" TEXT,
ALTER COLUMN "password_hash" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_github_id_key" ON "users"("github_id");

-- Migration inicial oficial gerada a partir de prisma/schema.prisma
-- Projeto: FullFast (Terabits Software) — 4 tabelas do MVP + ganchos Pós-MVP

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'DEV');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "DeploymentStatus" AS ENUM ('QUEUED', 'BUILDING', 'DEPLOYING', 'ONLINE', 'COMPLETED', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- CreateTable: users
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'DEV',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: applications
CREATE TABLE IF NOT EXISTS "applications" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "repo_owner" TEXT NOT NULL,
    "repo_name" TEXT NOT NULL,
    "branch" TEXT NOT NULL DEFAULT 'main',
    "workflow_file" TEXT NOT NULL DEFAULT 'deploy.yml',
    "internal_port" INTEGER NOT NULL,
    "external_port" INTEGER NOT NULL,
    "domain" TEXT,
    "auto_deploy" BOOLEAN NOT NULL DEFAULT false,
    "webhook_secret" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable: env_variables
CREATE TABLE IF NOT EXISTS "env_variables" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "env_key" TEXT NOT NULL,
    "encrypted_value" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "auth_tag" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "env_variables_pkey" PRIMARY KEY ("id")
);

-- CreateTable: deployments
CREATE TABLE IF NOT EXISTS "deployments" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "triggered_by" TEXT NOT NULL,
    "image_tag" TEXT NOT NULL,
    "status" "DeploymentStatus" NOT NULL DEFAULT 'QUEUED',
    "is_rollback" BOOLEAN NOT NULL DEFAULT false,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "deployments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "applications_slug_key" ON "applications"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "applications_external_port_key" ON "applications"("external_port");
CREATE UNIQUE INDEX IF NOT EXISTS "applications_domain_key" ON "applications"("domain");
CREATE UNIQUE INDEX IF NOT EXISTS "env_variables_application_id_env_key_key" ON "env_variables"("application_id", "env_key");
CREATE INDEX IF NOT EXISTS "deployments_application_id_started_at_idx" ON "deployments"("application_id", "started_at" DESC);

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "env_variables" ADD CONSTRAINT "env_variables_application_id_fkey"
    FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "deployments" ADD CONSTRAINT "deployments_application_id_fkey"
    FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE "deployments" ADD CONSTRAINT "deployments_triggered_by_fkey"
    FOREIGN KEY ("triggered_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

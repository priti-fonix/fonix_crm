-- Baseline migration: captures existing schema state (users, tasks tables + enums)
-- These objects already exist in the database; this migration is marked as applied
-- without running, so Prisma can track future migrations from this point.

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('staff', 'client', 'lead');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female', 'other');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "first_name" VARCHAR(50) NOT NULL,
    "last_name" VARCHAR(50) NOT NULL,
    "user_type" "UserType" NOT NULL DEFAULT 'client',
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "role_id" INTEGER NOT NULL DEFAULT 0,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255),
    "image" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'active',
    "message_checked_at" TIMESTAMP(3),
    "notification_checked_at" TIMESTAMP(3),
    "is_primary_contact" BOOLEAN NOT NULL DEFAULT false,
    "job_title" VARCHAR(100) NOT NULL DEFAULT 'Untitled',
    "disable_login" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "address" TEXT,
    "alternative_address" TEXT,
    "phone" VARCHAR(20),
    "alternative_phone" VARCHAR(20),
    "dob" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_online" TIMESTAMP(3),
    "deleted" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(50) NOT NULL DEFAULT 'pending',
    "priority" VARCHAR(20) NOT NULL DEFAULT 'medium',
    "due_date" TIMESTAMP(3),
    "assigned_to" INTEGER,
    "created_by" INTEGER NOT NULL,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

/*
  Warnings:

  - You are about to drop the column `client_id` on the `projects` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "projects" DROP CONSTRAINT "projects_client_id_fkey";

-- AlterTable
ALTER TABLE "projects" DROP COLUMN "client_id",
ADD COLUMN     "client_name" VARCHAR(255);

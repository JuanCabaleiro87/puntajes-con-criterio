-- Los valores nuevos del enum van en su propia migración: Postgres no deja usar un valor
-- agregado en la misma transacción, y la migración siguiente lo usa en el índice parcial.

-- AlterEnum
ALTER TYPE "RatingStatus" ADD VALUE 'IN_REVIEW';
ALTER TYPE "RatingStatus" ADD VALUE 'REJECTED';

-- Migration: Adiciona campos de estatísticas ao OptimizationLog
-- Necessário para o histórico detalhado do motor MILP

ALTER TABLE "OptimizationLog"
  ADD COLUMN IF NOT EXISTS "scheduledCount" INTEGER,
  ADD COLUMN IF NOT EXISTS "failedCount"    INTEGER,
  ADD COLUMN IF NOT EXISTS "objectiveValue" DOUBLE PRECISION;

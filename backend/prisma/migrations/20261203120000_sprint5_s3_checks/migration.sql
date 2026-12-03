-- A-03 (cierre del Sprint 3, segunda parte de A4-05): los CHECK del contrato S3 §3.12 que todavía
-- no existían. Los de points_movements ya los creó 20261112120000_sprint4_arrastre_points_movements_integrity.
-- Escrito a mano (Prisma no modela CHECK). No borra ni corrige datos: si alguna fila no cumple, la
-- migración se detiene y dice cuál es la regla.

-- 1. Verificación previa
DO $$
DECLARE
  problems text[] := ARRAY[]::text[];
BEGIN
  IF EXISTS (SELECT 1 FROM "consumptions" WHERE "amount" <= 0 OR "points" < 0 OR "bonus_points" < 0) THEN
    problems := problems || 'consumptions con monto o puntos inválidos'::text;
  END IF;
  IF EXISTS (
    SELECT 1 FROM "consumptions"
    WHERE num_nonnulls("voided_at", "voided_by_account_id", "voided_reason")
      <> CASE WHEN "status" = 'VOIDED' THEN 3 ELSE 0 END
  ) THEN
    problems := problems || 'consumptions con los datos de anulación incompletos o de más'::text;
  END IF;
  IF EXISTS (
    SELECT 1 FROM "points_lots"
    WHERE "initial_points" <= 0 OR "remaining_points" < 0 OR "remaining_points" > "initial_points"
  ) THEN
    problems := problems || 'points_lots con puntos inválidos'::text;
  END IF;
  IF EXISTS (SELECT 1 FROM "customer_points" WHERE "debt" < 0 OR "lifetime_points" < 0) THEN
    problems := problems || 'customer_points con deuda o acumulados negativos'::text;
  END IF;
  IF EXISTS (
    SELECT 1 FROM "loyalty_program_configurations"
    WHERE "silver_min_points" <= 0 OR "gold_min_points" <= "silver_min_points"
  ) THEN
    problems := problems || 'loyalty_program_configurations con umbrales de nivel inválidos'::text;
  END IF;

  IF array_length(problems, 1) > 0 THEN
    RAISE EXCEPTION 'No se pueden crear los CHECK, hay que corregir antes: %', array_to_string(problems, '; ')
      USING ERRCODE = '23514';
  END IF;
END
$$;

-- 2. CHECK (§3.12)
ALTER TABLE "consumptions" ADD CONSTRAINT "consumptions_amount_check"
  CHECK ("amount" > 0);
ALTER TABLE "consumptions" ADD CONSTRAINT "consumptions_points_check"
  CHECK ("points" >= 0 AND "bonus_points" >= 0);
ALTER TABLE "consumptions" ADD CONSTRAINT "consumptions_void_fields_check"
  CHECK (num_nonnulls("voided_at", "voided_by_account_id", "voided_reason")
    = CASE WHEN "status" = 'VOIDED' THEN 3 ELSE 0 END);
ALTER TABLE "points_lots" ADD CONSTRAINT "points_lots_initial_points_check"
  CHECK ("initial_points" > 0);
ALTER TABLE "points_lots" ADD CONSTRAINT "points_lots_remaining_points_check"
  CHECK ("remaining_points" >= 0 AND "remaining_points" <= "initial_points");
ALTER TABLE "customer_points" ADD CONSTRAINT "customer_points_debt_check"
  CHECK ("debt" >= 0);
ALTER TABLE "customer_points" ADD CONSTRAINT "customer_points_lifetime_points_check"
  CHECK ("lifetime_points" >= 0);
ALTER TABLE "loyalty_program_configurations" ADD CONSTRAINT "loyalty_program_configurations_level_thresholds_check"
  CHECK ("silver_min_points" > 0 AND "gold_min_points" > "silver_min_points");

-- PROMO-CATALOGO (pedido de Denise, 04/12/2026): las promociones del local se guardan. Las activas las ve el
-- Cliente en el Inicio (foto horizontal) y en el detalle (foto vertical), y cada correo de promoción sale de una.
-- El borrado es lógico (deleted_at): los envíos viejos siguen apuntando a su promoción.

-- CreateEnum
CREATE TYPE "PromotionStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- AlterTable: los envíos anteriores al catálogo quedan con promotion_id NULL
ALTER TABLE "promotion_sends" ADD COLUMN     "promotion_id" INTEGER;

-- CreateTable
CREATE TABLE "promotions" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "schedule" VARCHAR(80),
    "status" "PromotionStatus" NOT NULL DEFAULT 'ACTIVE',
    "horizontal_photo_public_id" VARCHAR(255),
    "horizontal_photo_url" VARCHAR(500),
    "vertical_photo_public_id" VARCHAR(255),
    "vertical_photo_url" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- Escritos a mano (Prisma no modela CHECK): textos sin quedar vacíos y cada foto con su URL (o ninguna de las dos)
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_title_not_blank" CHECK (btrim("title") <> '');
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_description_not_blank" CHECK (btrim("description") <> '');
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_schedule_not_blank" CHECK ("schedule" IS NULL OR btrim("schedule") <> '');
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_horizontal_photo_pair"
  CHECK (("horizontal_photo_public_id" IS NULL) = ("horizontal_photo_url" IS NULL));
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_vertical_photo_pair"
  CHECK (("vertical_photo_public_id" IS NULL) = ("vertical_photo_url" IS NULL));

-- CreateIndex
CREATE INDEX "promotions_deleted_at_status_idx" ON "promotions"("deleted_at", "status");

-- CreateIndex
CREATE INDEX "promotion_sends_promotion_id_idx" ON "promotion_sends"("promotion_id");

-- AddForeignKey
ALTER TABLE "promotion_sends" ADD CONSTRAINT "promotion_sends_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Las dos propuestas fijas que hasta ahora estaban escritas en el frontend (S5-59) pasan a ser promociones
-- cargadas, así el Inicio del Cliente no queda vacío. Sin fotos: el Cliente ve la ilustración genérica hasta que
-- el Administrador las suba.
INSERT INTO "promotions" ("title", "description", "schedule", "status", "created_at", "updated_at") VALUES
  ('Pizza libre', 'Comé todas las pizzas que quieras. Te esperamos todos los viernes.', 'Viernes de 20:00 a 23:30', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('Merienda buffet', 'Dulces, salados y bebidas calientes para compartir. Todos los domingos.', 'Domingos de 16:00 a 19:00', 'ACTIVE', CURRENT_TIMESTAMP + interval '1 millisecond', CURRENT_TIMESTAMP + interval '1 millisecond');

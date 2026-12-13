-- D1.3.1.C: separate group-level activation from individual option availability.
-- Additive only: adds one column, no data loss, no price/choice changes.
ALTER TABLE "product_option_groups" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- FEAT-052 (SPEC-052-01): the categories are DJAFAT's own list. A restaurant picks one for its dish, an
-- admin adds to it and never deletes (menus point to it). Filled by the reference data
-- (`prisma/category-types.ts`), like the neighbourhoods.
CREATE TABLE "category_types" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "label_key" TEXT NOT NULL,
  "group_key" TEXT NOT NULL,
  "icon" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 999,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "from_reference_data" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "category_types_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "category_types_group_key_check"
    CHECK ("group_key" IN ('plats', 'douceurs', 'boissons', 'autres'))
);
CREATE UNIQUE INDEX "category_types_key_key" ON "category_types" ("key");
-- Two categories never share a name, case and accents aside (`placeNameKey` of @djafat/core).
CREATE UNIQUE INDEX "category_types_label_key_key" ON "category_types" ("label_key");

-- A restaurant's section (0046 added the column) points to the list; null for one named before it.
ALTER TABLE "menu_categories"
  ADD CONSTRAINT "menu_categories_kind_fkey"
  FOREIGN KEY ("kind") REFERENCES "category_types" ("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One section per category and restaurant: two dishes saved together never make two « Pizzas ».
CREATE UNIQUE INDEX "menu_categories_restaurant_id_kind_key"
  ON "menu_categories" ("restaurant_id", "kind") WHERE "kind" IS NOT NULL;

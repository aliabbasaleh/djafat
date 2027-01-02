-- FEAT-052 (SPEC-052-01): the type of a menu category, chosen from DJAFAT's list (`MENU_CATEGORY_KINDS`
-- of @djafat/core, checked by the API), for its icon and the customers' filter. Null: not chosen yet.
-- 0043 and 0045 are taken by two open pull requests.
ALTER TABLE "menu_categories" ADD COLUMN "kind" TEXT;

-- `GET /restaurants?kind=` and `GET /categories` read the active categories by type.
CREATE INDEX "menu_categories_kind_idx" ON "menu_categories" ("kind") WHERE "kind" IS NOT NULL;

-- FEAT-030.A: DJAFAT's own company profile, one row (id = 'global').
-- No document columns yet: RCCM/NIF certificate storage is FEAT-030.B.
CREATE TABLE "company_profile" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "legal_name" TEXT NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "rccm_number" TEXT,
    "nif_number" TEXT,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_profile_pkey" PRIMARY KEY ("id")
);

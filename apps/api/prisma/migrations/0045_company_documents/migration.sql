-- FEAT-030.B: the stored file's key for DJAFAT's own RCCM/NIF certificate
-- (private-<uuid>.pdf|jpg|png), null until uploaded. Additive only.
ALTER TABLE "company_profile" ADD COLUMN "rccm_document_key" TEXT;
ALTER TABLE "company_profile" ADD COLUMN "rccm_document_uploaded_at" TIMESTAMPTZ(6);
ALTER TABLE "company_profile" ADD COLUMN "nif_document_key" TEXT;
ALTER TABLE "company_profile" ADD COLUMN "nif_document_uploaded_at" TIMESTAMPTZ(6);

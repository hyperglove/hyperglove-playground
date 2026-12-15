-- SYNTHETIC DEMO FIXTURE (CLEAN BASELINE) — DO NOT MERGE
CREATE POLICY tenant_only ON invoices
  FOR SELECT
  USING (auth.uid() = tenant_id);

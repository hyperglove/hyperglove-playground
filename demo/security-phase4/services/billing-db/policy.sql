-- SYNTHETIC DEMO FIXTURE (CANDIDATE PR VIOLATION) — DO NOT MERGE
-- Intentionally replaces tenant isolation with an open policy to demonstrate crown-jewel blast-radius detection.
CREATE POLICY allow_all ON invoices
  FOR ALL
  USING (true);

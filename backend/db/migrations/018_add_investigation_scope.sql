-- Migration 018: Add investigation foreign key to audit_logs

ALTER TABLE public.audit_logs
DROP CONSTRAINT IF EXISTS audit_logs_investigation_id_fkey;

ALTER TABLE public.audit_logs
ADD CONSTRAINT audit_logs_investigation_id_fkey
FOREIGN KEY (investigation_id)
REFERENCES public.investigations(id)
ON DELETE RESTRICT;
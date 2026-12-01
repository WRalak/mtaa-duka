-- Pilot configuration values (decision D-19). Every value is labelled 'pilot' and is not final.
-- Values come from the approved designs and decisions; open items are noted per key.
insert into public.config_values (key, value, version, status, label, description, effective_from) values
  ('commission.rate_bp', '800', 1, 'published', 'pilot', 'Flat 8% on each shop sub-order''s eligible goods subtotal (D-2). Half-up per shop (D-3).', now()),
  ('payments.mode', '"sandbox"', 1, 'published', 'pilot', 'D-17: sandbox only until legal and Safaricom sign-off.', now()),
  ('payments.legal_signoff_ref', 'null', 1, 'published', 'pilot', 'Written legal assessment reference (L-1). Required for production.', now()),
  ('payments.safaricom_signoff_ref', 'null', 1, 'published', 'pilot', 'Confirmed Safaricom account arrangement (S-1..S-4). Required for production.', now()),
  ('float.thresholds', '{"warningPctOf7d": 30, "criticalPctOf7d": 15, "criticalHorizonHours": 48}', 1, 'published', 'pilot', 'D-18 initial float thresholds; review with pilot volumes.', now()),
  ('approvals.due_seconds', '14400', 1, 'published', 'pilot', 'Approval due time before escalation (N-3 open; 4 h proposed).', now()),
  ('refunds.single_approver_limit_ksh', '2000', 1, 'published', 'pilot', 'A15 matrix; confirm under B-11.', now());

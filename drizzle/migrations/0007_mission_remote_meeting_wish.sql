ALTER TABLE public.missions
  ADD COLUMN preferred_slot timestamptz,
  ADD COLUMN meeting_mode text CHECK (meeting_mode IN ('visioconférence', 'téléphone'));
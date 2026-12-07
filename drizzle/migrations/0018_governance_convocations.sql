ALTER TABLE public.governance_decisions
  ADD COLUMN meeting_time text NOT NULL DEFAULT '' CHECK (meeting_time = '' OR meeting_time ~ '^\d{2}:\d{2}$'),
  ADD COLUMN meeting_place text NOT NULL DEFAULT '' CHECK (char_length(meeting_place) <= 240),
  ADD COLUMN agenda text NOT NULL DEFAULT '' CHECK (char_length(agenda) <= 3000),
  ADD COLUMN convener text NOT NULL DEFAULT '' CHECK (char_length(convener) <= 180),
  ADD COLUMN convocation_sent_on date;
GRANT UPDATE (meeting_time, meeting_place, agenda, convener, convocation_sent_on) ON public.governance_decisions TO authenticated;
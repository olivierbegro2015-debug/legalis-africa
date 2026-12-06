CREATE TABLE public.missions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid(),
 service_slug text NOT NULL,
 title text NOT NULL,
 company text NOT NULL DEFAULT '',
 description text NOT NULL,
 status text NOT NULL DEFAULT 'à qualifier' CHECK (status IN ('brouillon','à qualifier','devis émis','accepté','pièces attendues','en cours','en validation','livré','clôturé','suspendu','attente de tiers','annulé','rejeté')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.missions TO authenticated;
GRANT ALL ON public.missions TO service_role;
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Clients read own missions" ON public.missions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Clients request own missions" ON public.missions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'à qualifier');
CREATE INDEX missions_user_id_idx ON public.missions(user_id);

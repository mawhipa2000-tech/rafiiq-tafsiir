CREATE TABLE public.lesson_ticks (
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  item text NOT NULL CHECK (item ~ '^(L([1-9]|[1-9][0-9]|1[0-4][0-9])|E[1-4])$'),
  ticked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id, item)
);
GRANT SELECT, INSERT, DELETE ON public.lesson_ticks TO authenticated;
GRANT ALL ON public.lesson_ticks TO service_role;
ALTER TABLE public.lesson_ticks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read ticks" ON public.lesson_ticks FOR SELECT TO authenticated USING (public.is_member(circle_id));
CREATE POLICY "own ticks insert" ON public.lesson_ticks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.is_member(circle_id));
CREATE POLICY "own ticks delete" ON public.lesson_ticks FOR DELETE TO authenticated USING (user_id = auth.uid());
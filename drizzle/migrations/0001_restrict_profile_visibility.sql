CREATE OR REPLACE FUNCTION public.shares_circle(_other uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.circle_members a
    JOIN public.circle_members b ON a.circle_id = b.circle_id
    WHERE a.user_id = auth.uid() AND b.user_id = _other
  )
$$;
REVOKE EXECUTE ON FUNCTION public.shares_circle(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shares_circle(uuid) TO authenticated;
DROP POLICY "profiles readable" ON public.profiles;
CREATE POLICY "profiles visible to self and circle mates" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_circle(id));
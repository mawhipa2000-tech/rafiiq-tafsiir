CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Friend',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles insert own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "profiles update own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1), 'Friend'))
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.circles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  invite_code text NOT NULL UNIQUE DEFAULT upper(substr(md5(random()::text),1,6)),
  daily_pages int NOT NULL DEFAULT 2,
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.circle_members (
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  current_page int NOT NULL DEFAULT 1,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);
CREATE TABLE public.progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  day date NOT NULL,
  from_page int NOT NULL,
  to_page int NOT NULL,
  note text,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (circle_id, user_id, day)
);
CREATE TABLE public.cheers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id uuid NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  from_user uuid NOT NULL DEFAULT auth.uid(),
  to_user uuid NOT NULL,
  day date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (circle_id, from_user, to_user, day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.circles, public.circle_members, public.progress, public.cheers TO authenticated;
GRANT ALL ON public.circles, public.circle_members, public.progress, public.cheers TO service_role;

CREATE OR REPLACE FUNCTION public.is_member(_circle uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.circle_members WHERE circle_id = _circle AND user_id = auth.uid())
$$;

ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cheers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "see circles" ON public.circles FOR SELECT TO authenticated USING (public.is_member(id) OR owner_id = auth.uid());
CREATE POLICY "create circles" ON public.circles FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "owner updates" ON public.circles FOR UPDATE TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "owner deletes" ON public.circles FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY "see members" ON public.circle_members FOR SELECT TO authenticated USING (public.is_member(circle_id));
CREATE POLICY "owner adds self" ON public.circle_members FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.circles c WHERE c.id = circle_id AND c.owner_id = auth.uid()));
CREATE POLICY "update own membership" ON public.circle_members FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "leave" ON public.circle_members FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "see progress" ON public.progress FOR SELECT TO authenticated USING (public.is_member(circle_id));
CREATE POLICY "log own" ON public.progress FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.is_member(circle_id));
CREATE POLICY "edit own" ON public.progress FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "delete own" ON public.progress FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE POLICY "see cheers" ON public.cheers FOR SELECT TO authenticated USING (public.is_member(circle_id));
CREATE POLICY "send cheers" ON public.cheers FOR INSERT TO authenticated WITH CHECK (from_user = auth.uid() AND public.is_member(circle_id));
CREATE POLICY "undo cheers" ON public.cheers FOR DELETE TO authenticated USING (from_user = auth.uid());

CREATE OR REPLACE FUNCTION public.join_circle(_code text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO cid FROM public.circles WHERE invite_code = upper(trim(_code));
  IF cid IS NULL THEN RAISE EXCEPTION 'Invite code not found'; END IF;
  INSERT INTO public.circle_members (circle_id, user_id) VALUES (cid, auth.uid()) ON CONFLICT DO NOTHING;
  RETURN cid;
END $$;
REVOKE EXECUTE ON FUNCTION public.join_circle(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.join_circle(text) TO authenticated;
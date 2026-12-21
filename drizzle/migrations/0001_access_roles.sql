CREATE TYPE public.app_role AS ENUM ('developer', 'client');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.assign_role_by_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.app_role;
BEGIN
  IF new.email_confirmed_at IS NULL THEN RETURN new; END IF;
  r := CASE lower(new.email)
    WHEN 'erikgoncalvesdamaia@gmail.com' THEN 'developer'::public.app_role
    WHEN 'goncalves.ericgabriel@gmail.com' THEN 'client'::public.app_role
    ELSE NULL END;
  IF r IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (new.id, r) ON CONFLICT DO NOTHING;
  END IF;
  RETURN new;
END $$;
REVOKE EXECUTE ON FUNCTION public.assign_role_by_email() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_created_assign_role AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.assign_role_by_email();
CREATE TRIGGER on_auth_user_confirmed_assign_role AFTER UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW WHEN (old.email_confirmed_at IS NULL AND new.email_confirmed_at IS NOT NULL)
EXECUTE FUNCTION public.assign_role_by_email();

INSERT INTO public.user_roles (user_id, role)
SELECT id, CASE lower(email) WHEN 'erikgoncalvesdamaia@gmail.com' THEN 'developer'::public.app_role ELSE 'client'::public.app_role END
FROM auth.users
WHERE email_confirmed_at IS NOT NULL AND lower(email) IN ('erikgoncalvesdamaia@gmail.com','goncalves.ericgabriel@gmail.com')
ON CONFLICT DO NOTHING;
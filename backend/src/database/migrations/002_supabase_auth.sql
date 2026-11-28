BEGIN;

-- Link the existing Bookwell profile row to Supabase Auth while keeping its
-- original ID. Orders, carts, reviews, and addresses continue to reference it.
ALTER TABLE public.users
  ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

DO $$
BEGIN
  IF to_regclass('auth.users') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
       FROM pg_constraint
       WHERE conname = 'users_auth_user_id_fkey'
         AND conrelid = 'public.users'::regclass
     ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_auth_user_id_fkey
      FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id_uidx
  ON public.users(auth_user_id)
  WHERE auth_user_id IS NOT NULL;

INSERT INTO public.roles (name)
VALUES ('customer'), ('admin')
ON CONFLICT (name) DO NOTHING;

COMMIT;

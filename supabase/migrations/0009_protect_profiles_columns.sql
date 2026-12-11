-- Migration 0009: Protege colunas sensíveis de public.profiles (RLS explícito + Trigger BEFORE UPDATE)

-- 1. Separar políticas RLS em public.profiles (remover política genérica FOR ALL)
DROP POLICY IF EXISTS "Usuário vê próprio perfil" ON "public"."profiles";
DROP POLICY IF EXISTS "Usuário atualiza próprio perfil" ON "public"."profiles";

CREATE POLICY "Usuário vê próprio perfil"
  ON "public"."profiles"
  FOR SELECT
  USING (("auth"."uid"() = "id"));

CREATE POLICY "Usuário atualiza próprio perfil"
  ON "public"."profiles"
  FOR UPDATE
  USING (("auth"."uid"() = "id"))
  WITH CHECK (("auth"."uid"() = "id"));

-- 2. Função de trigger BEFORE UPDATE para bloquear alteração direta de colunas sensíveis
CREATE OR REPLACE FUNCTION "public"."protect_sensitive_profile_columns"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  -- Permite alterações vindas de RPCs confiáveis (increment_usage / deduct_extra_ghost_credit)
  IF COALESCE(current_setting('app.bypass_profile_protection', true), '') = 'true' THEN
    RETURN NEW;
  END IF;

  -- Permite alterações feitas via service_role (webhooks, cron, rotas admin)
  IF COALESCE(auth.role(), '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Permite alterações administrativas diretas no SQL Editor / migrations (sem JWT PostgREST)
  IF COALESCE(auth.role(), '') = '' AND session_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Bloqueia qualquer alteração em colunas sensíveis de plano, créditos, Stripe, uso e flags de e-mail
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.plan IS DISTINCT FROM OLD.plan
    OR NEW.extra_ghost_credits IS DISTINCT FROM OLD.extra_ghost_credits
    OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
    OR NEW.plan_expires_at IS DISTINCT FROM OLD.plan_expires_at
    OR NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
    OR NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id
    OR NEW.usage_mia_generations IS DISTINCT FROM OLD.usage_mia_generations
    OR NEW.usage_outfit_generations IS DISTINCT FROM OLD.usage_outfit_generations
    OR NEW.usage_pieces_analyzed IS DISTINCT FROM OLD.usage_pieces_analyzed
    OR NEW.usage_wishlist_generations IS DISTINCT FROM OLD.usage_wishlist_generations
    OR NEW.usage_studio_generations IS DISTINCT FROM OLD.usage_studio_generations
    OR NEW.usage_model_generations IS DISTINCT FROM OLD.usage_model_generations
    OR NEW.usage_reset_at IS DISTINCT FROM OLD.usage_reset_at
    OR NEW.welcome_email_sent_at IS DISTINCT FROM OLD.welcome_email_sent_at
    OR NEW.trial_reminder_sent_at IS DISTINCT FROM OLD.trial_reminder_sent_at
  THEN
    RAISE EXCEPTION 'Alteração não permitida em coluna protegida do perfil'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION "public"."protect_sensitive_profile_columns"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."protect_sensitive_profile_columns"() FROM PUBLIC, "anon", "authenticated";

DROP TRIGGER IF EXISTS "trigger_protect_sensitive_profile_columns" ON "public"."profiles";
CREATE TRIGGER "trigger_protect_sensitive_profile_columns"
  BEFORE UPDATE ON "public"."profiles"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."protect_sensitive_profile_columns"();

-- 3. Atualizar RPCs SECURITY DEFINER para sinalizar bypass local controlado ao atualizar uso/créditos
CREATE OR REPLACE FUNCTION "public"."increment_usage"("user_id" "uuid", "column_name" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $_$
DECLARE
  caller uuid := auth.uid();
  allowed_columns text[] := ARRAY[
    'usage_mia_generations',
    'usage_outfit_generations',
    'usage_pieces_analyzed',
    'usage_wishlist_generations',
    'usage_studio_generations',
    'usage_model_generations'
  ];
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  IF NOT (column_name = ANY(allowed_columns)) THEN
    RAISE EXCEPTION 'Coluna inválida: %', column_name;
  END IF;

  PERFORM set_config('app.bypass_profile_protection', 'true', true);

  EXECUTE format('UPDATE profiles SET %I = %I + 1 WHERE id = $1', column_name, column_name)
  USING caller;

  PERFORM set_config('app.bypass_profile_protection', 'false', true);
END;
$_$;

ALTER FUNCTION "public"."increment_usage"("user_id" "uuid", "column_name" "text") OWNER TO "postgres";
REVOKE ALL ON FUNCTION "public"."increment_usage"("uuid", "text") FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."increment_usage"("uuid", "text") TO "authenticated", "service_role";

CREATE OR REPLACE FUNCTION "public"."deduct_extra_ghost_credit"("user_id" "uuid") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $_$
DECLARE
  caller uuid := auth.uid();
  new_balance integer;
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  PERFORM set_config('app.bypass_profile_protection', 'true', true);

  UPDATE profiles
  SET extra_ghost_credits = GREATEST(0, COALESCE(extra_ghost_credits, 0) - 1)
  WHERE id = caller AND COALESCE(extra_ghost_credits, 0) > 0
  RETURNING extra_ghost_credits INTO new_balance;

  PERFORM set_config('app.bypass_profile_protection', 'false', true);

  RETURN COALESCE(new_balance, 0);
END;
$_$;

ALTER FUNCTION "public"."deduct_extra_ghost_credit"("uuid") OWNER TO "postgres";
REVOKE ALL ON FUNCTION "public"."deduct_extra_ghost_credit"("uuid") FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."deduct_extra_ghost_credit"("uuid") TO "authenticated", "service_role";

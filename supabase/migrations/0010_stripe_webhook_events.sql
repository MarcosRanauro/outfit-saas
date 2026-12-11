-- Migration 0010: Tabela de idempotência para eventos do webhook Stripe

CREATE TABLE IF NOT EXISTS "public"."stripe_webhook_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "stripe_event_id" "text" NOT NULL,
    "event_type" "text" NOT NULL,
    "stripe_session_id" "text",
    "user_id" "uuid",
    "processed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "stripe_webhook_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "stripe_webhook_events_stripe_event_id_key" UNIQUE ("stripe_event_id"),
    CONSTRAINT "stripe_webhook_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL
);

ALTER TABLE "public"."stripe_webhook_events" OWNER TO "postgres";

ALTER TABLE "public"."stripe_webhook_events" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."stripe_webhook_events" FROM PUBLIC, "anon", "authenticated";
GRANT ALL ON TABLE "public"."stripe_webhook_events" TO "service_role";

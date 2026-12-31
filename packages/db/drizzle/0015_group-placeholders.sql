CREATE TABLE "financial_participant" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text,
	"group_id" uuid,
	"display_name" text,
	CONSTRAINT "financial_participant_identity_check" CHECK (
      ("financial_participant"."account_id" is not null and "financial_participant"."id" = "financial_participant"."account_id"
        and "financial_participant"."group_id" is null and "financial_participant"."display_name" is null)
      or ("financial_participant"."account_id" is null and "financial_participant"."group_id" is not null and "financial_participant"."display_name" is not null)
    )
);
--> statement-breakpoint
ALTER TABLE "financial_participant" ADD CONSTRAINT "financial_participant_account_id_user_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_participant" ADD CONSTRAINT "financial_participant_group_id_expense_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."expense_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "financial_participant_group_idx" ON "financial_participant" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "financial_participant_account_idx" ON "financial_participant" USING btree ("account_id");--> statement-breakpoint
CREATE FUNCTION "public"."register_account_participant"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "public"."financial_participant" ("id", "account_id")
  VALUES (NEW."id", NEW."id");
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "register_account_participant"
AFTER INSERT ON "public"."user"
FOR EACH ROW EXECUTE FUNCTION "public"."register_account_participant"();
--> statement-breakpoint
-- The trigger locks out concurrent account inserts until the backfill commits.
INSERT INTO "public"."financial_participant" ("id", "account_id")
SELECT "id", "id" FROM "public"."user";
--> statement-breakpoint
ALTER TABLE "expense_payment" DROP CONSTRAINT "expense_payment_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "expense_split" DROP CONSTRAINT "expense_split_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "expense" DROP CONSTRAINT "expense_payer_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "group_member" DROP CONSTRAINT "group_member_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "ledger_entry" DROP CONSTRAINT "ledger_entry_debtor_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "ledger_entry" DROP CONSTRAINT "ledger_entry_creditor_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "ledger_valuation" DROP CONSTRAINT "ledger_valuation_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "settlement" DROP CONSTRAINT "settlement_from_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "settlement" DROP CONSTRAINT "settlement_to_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "expense_payment" ADD CONSTRAINT "expense_payment_user_id_financial_participant_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_split" ADD CONSTRAINT "expense_split_user_id_financial_participant_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_payer_id_financial_participant_id_fk" FOREIGN KEY ("payer_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_member" ADD CONSTRAINT "group_member_user_id_financial_participant_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entry" ADD CONSTRAINT "ledger_entry_debtor_id_financial_participant_id_fk" FOREIGN KEY ("debtor_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_entry" ADD CONSTRAINT "ledger_entry_creditor_id_financial_participant_id_fk" FOREIGN KEY ("creditor_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ledger_valuation" ADD CONSTRAINT "ledger_valuation_user_id_financial_participant_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement" ADD CONSTRAINT "settlement_from_user_id_financial_participant_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement" ADD CONSTRAINT "settlement_to_user_id_financial_participant_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."financial_participant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE VIEW "public"."participant_profile" AS (
  select "user_id", "display_name", "avatar_url", "home_currency", false as "is_placeholder"
  from "profile"
  union all
  select participant."id", participant."display_name", null::text, expense_group."currency", true
  from "financial_participant" as participant
  join "expense_group" as expense_group on expense_group."id" = participant."group_id"
);

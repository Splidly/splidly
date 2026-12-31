CREATE TABLE "placeholder_merge" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"source_id" text NOT NULL,
	"target_id" text NOT NULL,
	"proposed_by" text NOT NULL,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settlement" ADD COLUMN "internal_after_merge" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "placeholder_merge" ADD CONSTRAINT "placeholder_merge_group_id_expense_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."expense_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "placeholder_merge" ADD CONSTRAINT "placeholder_merge_source_id_financial_participant_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."financial_participant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "placeholder_merge" ADD CONSTRAINT "placeholder_merge_target_id_user_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "placeholder_merge" ADD CONSTRAINT "placeholder_merge_proposed_by_user_id_fk" FOREIGN KEY ("proposed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "placeholder_merge_source_idx" ON "placeholder_merge" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "placeholder_merge_group_idx" ON "placeholder_merge" USING btree ("group_id");
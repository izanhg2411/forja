ALTER TABLE "workouts" ADD COLUMN "finished_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workouts" ADD COLUMN "score" integer;--> statement-breakpoint
ALTER TABLE "workouts" ADD COLUMN "review" jsonb;
CREATE TABLE "pr_goals" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" integer NOT NULL,
	"date" date NOT NULL,
	"weight" double precision NOT NULL,
	"reps" integer NOT NULL,
	"created_on" date NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pr_goals" ADD CONSTRAINT "pr_goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pr_goals" ADD CONSTRAINT "pr_goals_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pr_goals_user_date_idx" ON "pr_goals" USING btree ("user_id","date");
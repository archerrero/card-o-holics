CREATE TABLE "saved_tables" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"game_id" text NOT NULL,
	"seat_count" integer NOT NULL,
	"listed" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "saved_tables_code_unique" UNIQUE("code")
);

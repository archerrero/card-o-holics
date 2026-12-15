ALTER TABLE "users" ADD COLUMN "admin" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE "users" SET "admin" = true WHERE lower("email") = 'argntm@gmail.com';

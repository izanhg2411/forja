ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
-- las cuentas que ya existían reciben un usuario a partir de su nombre («Izan» → «izan»; si se repite, «izan_3f2a1c»). Se puede cambiar en Editar perfil.
WITH base AS (
  SELECT id, left(coalesce(nullif(regexp_replace(translate(lower(name), 'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc'), '[^a-z0-9]', '', 'g'), ''), 'atleta'), 13) AS b,
    row_number() OVER (PARTITION BY left(coalesce(nullif(regexp_replace(translate(lower(name), 'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc'), '[^a-z0-9]', '', 'g'), ''), 'atleta'), 13) ORDER BY created_at) AS n
  FROM "users" WHERE NOT is_demo
)
UPDATE "users" u SET "username" = CASE WHEN base.n = 1 AND length(base.b) >= 3 THEN base.b ELSE base.b || '_' || left(replace(u.id::text, '-', ''), 6) END
FROM base WHERE base.id = u.id;--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_idx" ON "users" USING btree (lower("username"));

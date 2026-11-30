-- Áreas do painel por conta. As contas que já existem continuam podendo tudo.
ALTER TABLE "User" ADD COLUMN "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
UPDATE "User" SET "permissions" = ARRAY['inbox', 'content', 'documents', 'accounts'];

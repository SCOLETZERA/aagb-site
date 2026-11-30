-- Imagem opcional em projetos e produtos (as notícias já tinham).
ALTER TABLE "Project" ADD COLUMN "image" TEXT, ADD COLUMN "imageAlt" TEXT;
ALTER TABLE "Product" ADD COLUMN "image" TEXT, ADD COLUMN "imageAlt" TEXT;

-- Imagens enviadas pelo painel, guardadas no banco.
CREATE TABLE "ContentImage" (
    "id" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContentImage_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "ContentImage" ENABLE ROW LEVEL SECURITY;

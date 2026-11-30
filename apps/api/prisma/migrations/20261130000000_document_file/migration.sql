-- CreateTable
CREATE TABLE "DocumentFile" (
    "storedName" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentFile_pkey" PRIMARY KEY ("storedName")
);


-- Segunda barreira, como nas outras tabelas: o esquema já é fechado para os papéis públicos do Supabase.
ALTER TABLE "DocumentFile" ENABLE ROW LEVEL SECURITY;

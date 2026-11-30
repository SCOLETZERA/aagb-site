import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Readable } from 'node:stream'
import type { PrismaClient } from '@prisma/client'

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024
/** Com os PDFs no banco (hospedagem sem disco, como a Vercel): abaixo do limite de 4,5 MB por envio da Vercel. */
export const MAX_DATABASE_DOCUMENT_BYTES = 4 * 1024 * 1024

/** Confere o tipo pelo conteúdo (assinatura "%PDF-"), não pela extensão nem pelo tipo informado. */
export const isPdf = (data: Buffer) => data.subarray(0, 5).toString('latin1') === '%PDF-'

export interface DocumentStore {
  /** Tamanho máximo aceito por arquivo. */
  maxBytes: number
  save(data: Buffer): Promise<string>
  read(storedName: string): Promise<Buffer | Readable>
  remove(storedName: string): Promise<void>
}

const newStoredName = () => `${randomUUID()}.pdf`

/** Armazena arquivos com nome aleatório: o nome enviado nunca vira caminho no disco. */
export function createDocumentStore(uploadDir: string): DocumentStore & { fullPath(storedName: string): string } {
  const dir = path.resolve(uploadDir)
  const fullPath = (storedName: string) => {
    if (!/^[0-9a-f-]{36}\.pdf$/.test(storedName)) throw new Error('Nome de arquivo armazenado inválido.')
    return path.join(dir, storedName)
  }

  return {
    maxBytes: MAX_DOCUMENT_BYTES,
    fullPath,
    async save(data: Buffer): Promise<string> {
      await mkdir(dir, { recursive: true })
      const storedName = newStoredName()
      await writeFile(fullPath(storedName), data, { flag: 'wx', mode: 0o640 })
      return storedName
    },
    read: async (storedName: string) => createReadStream(fullPath(storedName)),
    remove: (storedName: string) => unlink(fullPath(storedName)).catch(() => undefined),
  }
}

/** Guarda os PDFs no próprio banco, para hospedagens sem disco gravável (branch de teste na Vercel). */
export function createDatabaseDocumentStore(prisma: PrismaClient): DocumentStore {
  return {
    maxBytes: MAX_DATABASE_DOCUMENT_BYTES,
    async save(data: Buffer): Promise<string> {
      const storedName = newStoredName()
      await prisma.documentFile.create({ data: { storedName, data: new Uint8Array(data) } })
      return storedName
    },
    async read(storedName: string) {
      const file = await prisma.documentFile.findUnique({ where: { storedName } })
      if (!file) throw new Error('Arquivo do documento não encontrado no banco.')
      return Buffer.from(file.data)
    },
    async remove(storedName: string) {
      await prisma.documentFile.deleteMany({ where: { storedName } })
    },
  }
}

/** Nome de download legível e seguro para o cabeçalho Content-Disposition. */
export function contentDisposition(title: string): string {
  const printable = [...title.normalize('NFC')].map((c) => (c.charCodeAt(0) < 0x20 ? ' ' : c)).join('')
  const base = printable.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'documento'
  const ascii = base.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/[%;]/g, '').trim() || 'documento'
  return `attachment; filename="${ascii}.pdf"; filename*=UTF-8''${encodeURIComponent(`${base}.pdf`)}`
}

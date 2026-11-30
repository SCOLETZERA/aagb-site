/**
 * Tamanho máximo do PDF aceito no painel, em MB. O padrão (10) é o da API com os PDFs em disco.
 * Na Vercel (branch de teste), os PDFs ficam no banco com limite de 4 MB: VITE_DOCUMENT_MAX_MB=4.
 */
export function documentMaxMb(value: string | undefined): number {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : 10
}

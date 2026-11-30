const apiBase = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/**
 * Endereço para exibir uma imagem do conteúdo. As enviadas pelo painel ficam na API (`/api/images/…`):
 * quando a API está em outro endereço, o caminho ganha esse endereço na frente. As demais ficam como estão.
 */
export function imageUrl(src: string): string {
  return src.startsWith('/api/') && apiBase ? `${apiBase}${src}` : src
}

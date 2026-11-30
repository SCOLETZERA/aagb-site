import { useId, useState, type ChangeEvent } from 'react'
import { FormError, TextField } from '@/components/ui/Field'
import { imageUrl } from '@/lib/imageUrl'
import { ApiError } from '@/services/api'
import { useAdminAuth } from './AdminAuth'
import { shrinkImage } from './shrinkImage'
import styles from './admin.module.css'

/**
 * Imagem opcional de notícia, projeto ou produto: escolher do aparelho (galeria ou câmera) ou digitar um endereço.
 * A foto é reduzida no aparelho e enviada na hora; o campo guarda só o endereço devolvido pela API.
 */
export function ImageField({
  label,
  value,
  error,
  onChange,
}: {
  label: string
  value: string
  error?: string | undefined
  onChange(value: string): void
}) {
  const { client } = useAdminAuth()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const inputId = useId()

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // escolher a mesma foto de novo dispara de novo
    if (!file) return
    setBusy(true)
    setProblem(null)
    try {
      let reduced: Blob
      try {
        reduced = await shrinkImage(file)
      } catch {
        setProblem('Não foi possível abrir essa imagem. Tente outra foto.')
        return
      }
      const form = new FormData()
      form.append('file', reduced, 'imagem.jpg')
      const { url } = await client.request<{ url: string }>('/admin/images', { method: 'POST', body: form })
      onChange(url)
    } catch (err) {
      setProblem(err instanceof ApiError ? err.message : 'Não foi possível enviar a imagem.')
    } finally {
      setBusy(false)
    }
  }

  const src = value.trim()
  return (
    <div className={styles.imageField}>
      <p className={styles.imageFieldLabel}>{label}</p>
      {src && <img className={styles.imagePreview} src={imageUrl(src)} alt="Prévia da imagem" />}
      <div className={styles.imageActions}>
        <label htmlFor={inputId} className={styles.fileButton} aria-disabled={busy}>
          {busy ? 'Enviando imagem…' : 'Escolher imagem do aparelho'}
        </label>
        <input
          id={inputId}
          className="visually-hidden"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          aria-label="Escolher imagem do aparelho"
          disabled={busy}
          onChange={(e) => void pick(e)}
        />
        {src && (
          <button type="button" className={`${styles.linkButton} ${styles.danger}`} onClick={() => onChange('')}>
            Remover imagem
          </button>
        )}
      </div>
      {problem && <FormError>{problem}</FormError>}
      <TextField
        label="Ou endereço da imagem"
        hint="Caminho /img/… ou endereço https. Preenchido sozinho ao escolher uma imagem."
        value={value}
        error={error}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

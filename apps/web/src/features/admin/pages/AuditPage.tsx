import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/Field'
import { EmptyState, ResourceState } from '@/components/ui/States'
import { formatDateTime } from '../format'
import { STATUS_LABEL, type Account, type AuditEntry, type InboxStatus } from '../types'
import { AdminHeader, Pager, useAdminResource } from '../ui'
import styles from '../admin.module.css'

const PAGE_SIZE = 100

const WHAT: Record<string, string> = {
  order: 'pedido',
  'service-request': 'solicitação de serviço',
  'donation-offer': 'oferta de doação',
  news: 'notícia',
  projects: 'projeto',
  partners: 'parceiro',
  products: 'produto',
  services: 'serviço',
  needs: 'necessidade',
  donations: 'doação recebida',
  documents: 'documento',
  users: 'conta',
}

const VERB: Record<string, string> = {
  create: 'cadastrou',
  update: 'editou',
  delete: 'excluiu',
  anonymize: 'apagou os dados pessoais de',
  'password-reset': 'trocou a senha de',
  'cli-upsert': 'criou pelo terminal a',
}

/** "order.status.cancelado" → "mudou pedido para Cancelado"; "products.update" → "editou produto". */
export function describeAction(action: string): string {
  if (action === 'auth.login') return 'entrou no painel'
  if (action === 'auth.confirm') return 'confirmou a senha'
  if (action === 'auth.confirm-failed') return 'errou a senha ao confirmar'
  const [what = '', verb = '', extra] = action.split('.')
  const noun = WHAT[what] ?? what
  if (verb === 'status' && extra) return `mudou ${noun} para ${STATUS_LABEL[extra as InboxStatus] ?? extra}`
  return `${VERB[verb] ?? verb} ${noun}`.trim()
}

/** Opções do filtro "O quê": a parte da ação antes do primeiro ponto. */
const WHAT_FILTER: { value: string; label: string }[] = [
  { value: 'auth', label: 'Entradas e confirmações de senha' },
  { value: 'order', label: 'Pedidos' },
  { value: 'service-request', label: 'Solicitações de serviço' },
  { value: 'donation-offer', label: 'Ofertas de doação' },
  { value: 'news', label: 'Notícias' },
  { value: 'projects', label: 'Projetos' },
  { value: 'partners', label: 'Parceiros' },
  { value: 'products', label: 'Produtos' },
  { value: 'services', label: 'Serviços' },
  { value: 'needs', label: 'Necessidades' },
  { value: 'donations', label: 'Doações recebidas' },
  { value: 'documents', label: 'Documentos' },
  { value: 'users', label: 'Contas' },
]

type Filters = { userId: string; what: string; target: string; from: string; to: string }
const NO_FILTERS: Filters = { userId: '', what: '', target: '', from: '', to: '' }

/** Monta o endereço da auditoria. Datas valem o dia inteiro, no horário de quem usa o painel. */
function auditPath(filters: Filters, page: number): string {
  const query = new URLSearchParams({ page: String(page) })
  if (filters.userId) query.set('userId', filters.userId)
  if (filters.what) query.set('what', filters.what)
  if (filters.target.trim()) query.set('target', filters.target.trim())
  if (filters.from) query.set('from', new Date(`${filters.from}T00:00:00`).toISOString())
  if (filters.to) query.set('to', new Date(`${filters.to}T23:59:59.999`).toISOString())
  return `/admin/audit?${query.toString()}`
}

export function AuditPage() {
  const [page, setPage] = useState(1)
  // `draft` é o que está nos campos; `applied`, o que já foi buscado (muda ao tocar em Filtrar).
  const [draft, setDraft] = useState<Filters>(NO_FILTERS)
  const [applied, setApplied] = useState<Filters>(NO_FILTERS)
  const log = useAdminResource<AuditEntry[]>(auditPath(applied, page))
  const accounts = useAdminResource<Account[]>('/admin/users')

  const who = [
    { value: '', label: 'Todos' },
    ...(accounts.data ?? []).map((a) => ({ value: a.id, label: a.name })),
    { value: 'sistema', label: 'Sistema (automático)' },
  ]
  const set = (name: keyof Filters) => (e: { target: { value: string } }) => setDraft((f) => ({ ...f, [name]: e.target.value }))

  function apply(e: FormEvent) {
    e.preventDefault()
    setApplied(draft)
    setPage(1)
  }

  function clear() {
    setDraft(NO_FILTERS)
    setApplied(NO_FILTERS)
    setPage(1)
  }

  return (
    <>
      <AdminHeader
        title="Auditoria"
        description="Quem fez o quê no painel. O registro guarda só identificadores, nunca nome ou telefone de quem fez pedido."
      />
      <form className={styles.auditFilters} onSubmit={apply} aria-label="Filtrar a auditoria">
        <SelectField label="Quem" options={who} value={draft.userId} onChange={set('userId')} />
        <SelectField label="O quê" options={[{ value: '', label: 'Tudo' }, ...WHAT_FILTER]} value={draft.what} onChange={set('what')} />
        <TextField label="Registro" hint="Ex.: mel-500g ou PD-7KQ2M9XA" maxLength={100} value={draft.target} onChange={set('target')} />
        <TextField label="De" type="date" value={draft.from} onChange={set('from')} />
        <TextField label="Até" type="date" value={draft.to} onChange={set('to')} />
        <div className={styles.auditFilterActions}>
          <Button type="submit">Filtrar</Button>
          <Button type="button" variant="secondary" onClick={clear}>
            Limpar
          </Button>
        </div>
      </form>
      {log.loading || log.error ? (
        <ResourceState resource={log} />
      ) : log.data!.length === 0 ? (
        <EmptyState title={page === 1 ? 'Nenhum registro com esses filtros.' : 'Não há mais registros.'} />
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Quem</th>
                  <th scope="col">O quê</th>
                  <th scope="col">Registro</th>
                </tr>
              </thead>
              <tbody>
                {log.data!.map((e) => (
                  <tr key={e.id}>
                    <td>{formatDateTime(e.createdAt)}</td>
                    <td>{e.user?.name ?? 'Sistema'}</td>
                    <td>{describeAction(e.action)}</td>
                    <td className={styles.muted}>{e.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} hasNext={log.data!.length === PAGE_SIZE} onChange={setPage} />
        </>
      )}
    </>
  )
}

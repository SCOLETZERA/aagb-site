import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { FormError, TextField } from '@/components/ui/Field'
import { ResourceState } from '@/components/ui/States'
import { useToast } from '@/features/toast/ToastContext'
import { ApiError } from '@/services/api'
import { useAdminAuth, useAdminUser } from '../AdminAuth'
import { formatDateTime } from '../format'
import { ADMIN_PERMISSIONS, PERMISSION_LABEL, type Account, type AdminPermission } from '../types'
import { useConfirmPassword } from '../useConfirmPassword'
import { AdminHeader, useAdminResource } from '../ui'
import styles from '../admin.module.css'

type Dialog = { kind: 'new' } | { kind: 'password'; account: Account } | { kind: 'permissions'; account: Account } | null
type Guard = ReturnType<typeof useConfirmPassword>['guard']

export function AccountsPage() {
  const me = useAdminUser()
  const { client } = useAdminAuth()
  const toast = useToast()
  const accounts = useAdminResource<Account[]>('/admin/users')
  const [dialog, setDialog] = useState<Dialog>(null)
  const { guard, dialog: confirmDialog } = useConfirmPassword()

  async function update(account: Account, body: { active: boolean }, done: string) {
    try {
      await guard(() => client.request(`/admin/users/${account.id}`, { method: 'PATCH', body }))
      toast.show(done)
      accounts.reload()
    } catch (error) {
      toast.show(error instanceof ApiError ? error.message : 'Não foi possível salvar.')
    }
  }

  return (
    <>
      <AdminHeader
        title="Contas do painel"
        description="Quem pode entrar no painel e o que cada pessoa pode fazer. Mudar permissões ou desativar vale na hora."
        actions={<Button onClick={() => setDialog({ kind: 'new' })}>Nova conta</Button>}
      />
      {accounts.loading || accounts.error ? (
        <ResourceState resource={accounts} />
      ) : (
        <ul className={styles.items}>
          {accounts.data!.map((a) => {
            const self = a.id === me.id
            return (
              <li key={a.id} className={styles.item}>
                <div className={styles.itemHead}>
                  <h2>
                    {a.name}
                    {self && ' (você)'}
                  </h2>
                  <span className={styles.muted}>{a.email}</span>
                  {!a.active && <span className={`${styles.status} ${styles['status-cancelado']}`}>Desativada</span>}
                </div>
                <p className={styles.muted}>Criada em {formatDateTime(a.createdAt)}</p>
                <p className={styles.muted}>{describePermissions(a.permissions)}</p>
                <div className={styles.actions}>
                  <button type="button" className={styles.linkButton} onClick={() => setDialog({ kind: 'permissions', account: a })}>
                    Permissões <span className="visually-hidden">de {a.name}</span>
                  </button>
                  <button type="button" className={styles.linkButton} onClick={() => setDialog({ kind: 'password', account: a })}>
                    Trocar senha <span className="visually-hidden">de {a.name}</span>
                  </button>
                  {!self && (
                    <button
                      type="button"
                      className={`${styles.linkButton} ${a.active ? styles.danger : ''}`}
                      onClick={() => {
                        if (a.active && !window.confirm(`Desativar a conta de ${a.name}? A pessoa sai do painel na hora.`)) return
                        void update(a, { active: !a.active }, a.active ? 'Conta desativada.' : 'Conta reativada.')
                      }}
                    >
                      {a.active ? 'Desativar' : 'Reativar'}
                      {' '}
                      <span className="visually-hidden">{a.name}</span>
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <Drawer
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={
          dialog?.kind === 'password'
            ? `Nova senha para ${dialog.account.name}`
            : dialog?.kind === 'permissions'
              ? `Permissões de ${dialog.account.name}`
              : 'Nova conta'
        }
      >
        {dialog?.kind === 'new' && (
          <NewAccountForm
            guard={guard}
            onDone={() => {
              toast.show('Conta criada.')
              setDialog(null)
              accounts.reload()
            }}
          />
        )}
        {dialog?.kind === 'permissions' && (
          <PermissionsForm
            guard={guard}
            account={dialog.account}
            self={dialog.account.id === me.id}
            onDone={() => {
              toast.show('Permissões salvas.')
              setDialog(null)
              accounts.reload()
            }}
          />
        )}
        {dialog?.kind === 'password' && (
          <PasswordForm
            guard={guard}
            account={dialog.account}
            onDone={() => {
              toast.show('Senha trocada. As sessões abertas dessa conta foram encerradas.')
              setDialog(null)
            }}
          />
        )}
      </Drawer>
      {confirmDialog}
    </>
  )
}

/** "Pode usar: Conteúdo do site, Documentos", na ordem das áreas. */
function describePermissions(permissions: readonly AdminPermission[] = []): string {
  const names = ADMIN_PERMISSIONS.filter((p) => permissions.includes(p)).map((p) => PERMISSION_LABEL[p])
  return names.length ? `Pode usar: ${names.join(', ')}` : 'Nenhuma área liberada (só o Resumo).'
}

/** Conta nova começa com tudo, menos "Contas e auditoria" (o mesmo padrão do servidor). */
const DEFAULT_PERMISSIONS: AdminPermission[] = ADMIN_PERMISSIONS.filter((p) => p !== 'accounts')

/** Caixinhas das áreas. `locked` fica marcada e não pode ser desmarcada. */
function PermissionChecks({
  value,
  onChange,
  locked,
}: {
  value: AdminPermission[]
  onChange(next: AdminPermission[]): void
  locked?: AdminPermission
}) {
  const toggle = (p: AdminPermission, on: boolean) =>
    onChange(ADMIN_PERMISSIONS.filter((x) => (x === p ? on : value.includes(x))))
  return (
    <fieldset className={styles.permissions}>
      <legend>O que a pessoa pode fazer</legend>
      {ADMIN_PERMISSIONS.map((p) => (
        <label key={p} className={styles.check}>
          <input
            type="checkbox"
            checked={value.includes(p) || p === locked}
            disabled={p === locked}
            onChange={(e) => toggle(p, e.target.checked)}
          />
          {PERMISSION_LABEL[p]}
        </label>
      ))}
      {locked && <p className={styles.muted}>Você não pode tirar de si mesmo "{PERMISSION_LABEL[locked]}".</p>}
    </fieldset>
  )
}

function PermissionsForm({ guard, account, self, onDone }: { guard: Guard; account: Account; self: boolean; onDone(): void }) {
  const { client } = useAdminAuth()
  const [permissions, setPermissions] = useState<AdminPermission[]>(ADMIN_PERMISSIONS.filter((p) => account.permissions?.includes(p)))
  const form = useSubmit(async () => {
    const body = { permissions: self ? ADMIN_PERMISSIONS.filter((p) => p === 'accounts' || permissions.includes(p)) : permissions }
    await guard(() => client.request(`/admin/users/${account.id}`, { method: 'PATCH', body }))
    onDone()
  })

  return (
    <form onSubmit={form.submit} noValidate>
      <PermissionChecks value={permissions} onChange={setPermissions} {...(self ? { locked: 'accounts' as const } : {})} />
      {form.formError && <FormError>{form.formError}</FormError>}
      <Button type="submit" size="lg" fullWidth disabled={form.busy}>
        {form.busy ? 'Salvando…' : 'Salvar permissões'}
      </Button>
    </form>
  )
}

const PASSWORD_HINT = 'Pelo menos 12 caracteres. Uma frase com espaços é fácil de lembrar e difícil de adivinhar.'

function useSubmit(run: () => Promise<void>) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFormError(null)
    try {
      await run()
    } catch (error) {
      setErrors(error instanceof ApiError ? error.fields : {})
      setFormError(error instanceof ApiError ? error.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }
  return { errors, formError, busy, submit }
}

function NewAccountForm({ guard, onDone }: { guard: Guard; onDone(): void }) {
  const { client } = useAdminAuth()
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [permissions, setPermissions] = useState<AdminPermission[]>(DEFAULT_PERMISSIONS)
  const form = useSubmit(async () => {
    await guard(() => client.request('/admin/users', { method: 'POST', body: { ...values, permissions } }))
    onDone()
  })
  const bind = (name: keyof typeof values) => ({
    value: values[name],
    error: form.errors[name],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
  })

  return (
    <form onSubmit={form.submit} noValidate>
      <TextField label="Nome" autoComplete="off" {...bind('name')} />
      <TextField label="E-mail" type="email" autoComplete="off" {...bind('email')} />
      <TextField label="Senha inicial" type="password" autoComplete="new-password" hint={PASSWORD_HINT} {...bind('password')} />
      <PermissionChecks value={permissions} onChange={setPermissions} />
      {form.formError && <FormError>{form.formError}</FormError>}
      <Button type="submit" size="lg" fullWidth disabled={form.busy}>
        {form.busy ? 'Criando…' : 'Criar conta'}
      </Button>
    </form>
  )
}

function PasswordForm({ guard, account, onDone }: { guard: Guard; account: Account; onDone(): void }) {
  const { client } = useAdminAuth()
  const [password, setPassword] = useState('')
  const form = useSubmit(async () => {
    await guard(() => client.request(`/admin/users/${account.id}/password`, { method: 'PUT', body: { password } }))
    onDone()
  })

  return (
    <form onSubmit={form.submit} noValidate>
      <TextField
        label="Nova senha"
        type="password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        value={password}
        error={form.errors.password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {form.formError && <FormError>{form.formError}</FormError>}
      <Button type="submit" size="lg" fullWidth disabled={form.busy}>
        {form.busy ? 'Salvando…' : 'Trocar senha'}
      </Button>
    </form>
  )
}

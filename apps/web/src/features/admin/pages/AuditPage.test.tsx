import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/features/toast/ToastContext'
import { AdminApp } from '../AdminApp'

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const accounts = [
  { id: 'u1', email: 'ana@aagb.test', name: 'Ana Souza', active: true, permissions: ['inbox', 'content', 'documents', 'accounts'], createdAt: '2026-11-01T12:00:00.000Z' },
  { id: 'u2', email: 'joao@aagb.test', name: 'João Lima', active: true, permissions: ['inbox', 'content', 'documents', 'accounts'], createdAt: '2026-11-02T12:00:00.000Z' },
]
const entries = [
  { id: 'a1', action: 'products.delete', target: 'products:mel-500g', createdAt: '2026-11-30T12:00:00.000Z', user: { id: 'u2', name: 'João Lima' } },
]

function fakeApi() {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = String(input).replace('http://api.test/api', '')
    if (url === '/admin/auth/me') return json(200, { user: accounts[0] })
    if (url === '/admin/users') return json(200, accounts)
    if (url.startsWith('/admin/audit')) return json(200, entries)
    return json(404, { message: 'Não encontrado.' })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Parâmetros do último pedido à auditoria. */
const lastAuditQuery = (fetchMock: ReturnType<typeof fakeApi>) => {
  const urls = fetchMock.mock.calls.map(([input]) => String(input)).filter((u) => u.includes('/admin/audit'))
  return new URL(urls.at(-1)!).searchParams
}

function renderAudit() {
  return render(
    <MemoryRouter initialEntries={['/admin/auditoria']}>
      <ToastProvider>
        <Routes>
          <Route path="/admin/*" element={<AdminApp apiUrl="http://api.test" />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('auditoria: filtros', () => {
  it('filtra por quem, o quê, registro e período', async () => {
    const user = userEvent.setup()
    const fetchMock = fakeApi()
    renderAudit()
    expect(await screen.findByText('excluiu produto', {}, { timeout: 3000 })).toBeInTheDocument()

    await user.selectOptions(await screen.findByLabelText('Quem'), 'João Lima')
    await user.selectOptions(screen.getByLabelText('O quê'), 'Produtos')
    await user.type(screen.getByLabelText('Registro'), 'mel')
    await user.type(screen.getByLabelText('De'), '2026-11-01')
    await user.type(screen.getByLabelText('Até'), '2026-11-30')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))

    await waitFor(() => expect(lastAuditQuery(fetchMock).get('userId')).toBe('u2'))
    const query = lastAuditQuery(fetchMock)
    expect(query.get('what')).toBe('products')
    expect(query.get('target')).toBe('mel')
    expect(query.get('page')).toBe('1')
    // Datas do dia inteiro, no horário de quem está usando o painel.
    expect(new Date(query.get('from')!).getTime()).toBe(new Date(2026, 10, 1).getTime())
    expect(new Date(query.get('to')!).getTime()).toBe(new Date(2026, 10, 30, 23, 59, 59, 999).getTime())
  })

  it('"Sistema" filtra o que foi feito sem pessoa, e "Limpar" tira os filtros', async () => {
    const user = userEvent.setup()
    const fetchMock = fakeApi()
    renderAudit()
    await user.selectOptions(await screen.findByLabelText('Quem', {}, { timeout: 3000 }), 'Sistema (automático)')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    await waitFor(() => expect(lastAuditQuery(fetchMock).get('userId')).toBe('sistema'))

    await user.click(screen.getByRole('button', { name: 'Limpar' }))
    await waitFor(() => expect(lastAuditQuery(fetchMock).has('userId')).toBe(false))
    expect(screen.getByLabelText('Quem')).toHaveValue('')
  })

  it('sem resultado, avisa em vez de mostrar a tabela vazia', async () => {
    const user = userEvent.setup()
    const fetchMock = fakeApi()
    renderAudit()
    await screen.findByText('excluiu produto', {}, { timeout: 3000 })
    fetchMock.mockImplementation(async (input) => {
      const url = String(input).replace('http://api.test/api', '')
      if (url === '/admin/users') return json(200, accounts)
      return json(200, [])
    })
    await user.type(screen.getByLabelText('Registro'), 'nada')
    await user.click(screen.getByRole('button', { name: 'Filtrar' }))
    expect(await screen.findByText('Nenhum registro com esses filtros.')).toBeInTheDocument()
  })
})

import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/features/toast/ToastContext'
import { AdminApp } from './AdminApp'
import type { AdminUser } from './types'

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const editor: AdminUser = { id: 'u9', email: 'edita@aagb.test', name: 'Edita Conteúdo', permissions: ['content'] }

function renderAt(path: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = String(input).replace('http://api.test/api', '')
      if (url === '/admin/auth/me') return json(200, { user: editor })
      if (url.startsWith('/admin/content/')) return json(200, [])
      if (url === '/admin/reports/summary') return json(200, { orders: [], serviceRequests: [], donationOffers: [], sales: [] })
      return json(403, { message: 'Você não tem permissão para esta área.', code: 'forbidden' })
    }),
  )
  render(
    <MemoryRouter initialEntries={[path]}>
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

describe('painel conforme as permissões', () => {
  it('o menu mostra só o Resumo e as áreas liberadas', async () => {
    renderAt('/admin/conteudo/products')
    const nav = await screen.findByRole('navigation', { name: 'Painel' }, { timeout: 3000 })
    for (const name of ['Resumo', 'Notícias', 'Produtos']) expect(within(nav).getByRole('link', { name })).toBeInTheDocument()
    for (const name of ['Pedidos', 'Documentos', 'Contas', 'Auditoria']) {
      expect(within(nav).queryByRole('link', { name })).not.toBeInTheDocument()
    }
    expect(await screen.findByRole('button', { name: 'Cadastrar produto' })).toBeInTheDocument()
  })

  it('abrir o endereço de uma área sem permissão mostra um aviso, e não a página', async () => {
    renderAt('/admin/contas')
    expect(await screen.findByRole('heading', { name: 'Sem permissão' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova conta' })).not.toBeInTheDocument()
  })

  it('no Resumo, os números de pedidos não viram link para quem não tem essa área', async () => {
    renderAt('/admin')
    expect(await screen.findByText('Pedidos novos', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Pedidos novos/ })).not.toBeInTheDocument()
  })
})

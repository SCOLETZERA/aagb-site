import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/features/toast/ToastContext'
import { AdminApp } from '../AdminApp'

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const product = (id: string, name: string, active: boolean) => ({
  id, name, active, category: 'mel', priceCents: 1800, unit: 'pote', producer: 'Sítio', description: 'x', stock: 3, icon: 'leaf',
})

function fakeApi() {
  let products = [product('mel-500g', 'Mel 500 g', true), product('queijo-coalho', 'Queijo coalho', false)]
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input).replace('http://api.test/api', '')
    const method = init?.method ?? 'GET'
    if (url === '/admin/auth/me') return json(200, { user: { id: 'u1', email: 'ana@aagb.test', name: 'Ana Souza', permissions: ['inbox', 'content', 'documents', 'accounts'] } })
    if (url === '/admin/content/products') return json(200, products)
    const del = url.match(/^\/admin\/content\/products\/([\w-]+)$/)
    if (del && method === 'DELETE') {
      products = products.filter((p) => p.id !== del[1])
      return json(204)
    }
    return json(404, { message: 'Não encontrado.' })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('produtos: excluir', () => {
  it('produto fora de venda também pode ser excluído e some da lista', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    fakeApi()
    render(
      <MemoryRouter initialEntries={['/admin/conteudo/products']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/*" element={<AdminApp apiUrl="http://api.test" />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Excluir Queijo coalho' }, { timeout: 3000 }))
    expect(window.confirm).toHaveBeenCalledWith(expect.stringMatching(/some do painel e do site/))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Queijo coalho' })).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Mel 500 g' })).toBeInTheDocument()
  })
})

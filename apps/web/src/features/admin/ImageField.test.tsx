import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/features/toast/ToastContext'
import { AdminApp } from './AdminApp'
import { shrinkImage } from './shrinkImage'

// O navegador de teste não desenha imagens: a redução é simulada.
vi.mock('./shrinkImage', () => ({ shrinkImage: vi.fn(async () => new Blob(['jpeg reduzido'], { type: 'image/jpeg' })) }))

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const UPLOADED = '/api/images/11111111-2222-4333-8444-555555555555'

function fakeApi(uploadStatus = 201) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input).replace('http://api.test/api', '')
    const method = init?.method ?? 'GET'
    if (url === '/admin/auth/me') {
      return json(200, { user: { id: 'u1', email: 'ana@aagb.test', name: 'Ana Souza', permissions: ['content'] } })
    }
    if (url === '/admin/images' && method === 'POST') {
      return uploadStatus === 201 ? json(201, { url: UPLOADED }) : json(uploadStatus, { message: 'Use uma imagem JPG, PNG ou WebP.' })
    }
    if (url.startsWith('/admin/content/') && method === 'GET') return json(200, [])
    if (url.startsWith('/admin/content/') && method === 'POST') return json(201, {})
    return json(404, { message: 'Não encontrado.' })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const lastJson = (fetchMock: ReturnType<typeof fakeApi>, path: string) =>
  JSON.parse(String(fetchMock.mock.calls.filter(([input, init]) => String(input).endsWith(path) && init?.method === 'POST').at(-1)![1]!.body))

async function openNew(type: string, button: string) {
  render(
    <MemoryRouter initialEntries={[`/admin/conteudo/${type}`]}>
      <ToastProvider>
        <Routes>
          <Route path="/admin/*" element={<AdminApp apiUrl="http://api.test" />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  )
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: button }, { timeout: 3000 }))
  return { user, form: await screen.findByRole('dialog', { name: button }) }
}

const photo = () => new File(['foto grande do celular'], 'IMG_0001.jpg', { type: 'image/jpeg' })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('imagem do aparelho no painel', () => {
  it.each([
    ['news', 'Cadastrar notícia'],
    ['projects', 'Cadastrar projeto'],
    ['products', 'Cadastrar produto'],
  ])('%s: escolher a foto reduz, envia, mostra a prévia e salva o endereço', async (type, button) => {
    const fetchMock = fakeApi()
    const { user, form } = await openNew(type, button)

    await user.upload(within(form).getByLabelText('Escolher imagem do aparelho'), photo())

    expect(await within(form).findByRole('img', { name: 'Prévia da imagem' })).toHaveAttribute('src', UPLOADED)
    expect(shrinkImage).toHaveBeenCalledOnce()
    const sent = fetchMock.mock.calls.find(([input]) => String(input).endsWith('/admin/images'))![1]!.body as FormData
    expect((sent.get('file') as File).type).toBe('image/jpeg')

    await user.click(within(form).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(lastJson(fetchMock, `/admin/content/${type}`).image).toBe(UPLOADED))
  })

  it('a imagem é opcional e pode ser removida antes de salvar', async () => {
    const fetchMock = fakeApi()
    const { user, form } = await openNew('products', 'Cadastrar produto')
    await user.upload(within(form).getByLabelText('Escolher imagem do aparelho'), photo())
    await within(form).findByRole('img', { name: 'Prévia da imagem' })

    await user.click(within(form).getByRole('button', { name: 'Remover imagem' }))
    expect(within(form).queryByRole('img', { name: 'Prévia da imagem' })).not.toBeInTheDocument()

    await user.click(within(form).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(lastJson(fetchMock, '/admin/content/products')).not.toHaveProperty('image'))
  })

  it('arquivo que não é imagem aceita mostra o motivo, sem prévia', async () => {
    fakeApi(415)
    const { user, form } = await openNew('news', 'Cadastrar notícia')
    await user.upload(within(form).getByLabelText('Escolher imagem do aparelho'), photo())
    expect(await within(form).findByText('Use uma imagem JPG, PNG ou WebP.')).toBeInTheDocument()
    expect(within(form).queryByRole('img', { name: 'Prévia da imagem' })).not.toBeInTheDocument()
  })

  it('foto que o aparelho não consegue abrir avisa para tentar outra', async () => {
    fakeApi()
    vi.mocked(shrinkImage).mockRejectedValueOnce(new Error('formato'))
    const { user, form } = await openNew('news', 'Cadastrar notícia')
    await user.upload(within(form).getByLabelText('Escolher imagem do aparelho'), photo())
    expect(await within(form).findByText('Não foi possível abrir essa imagem. Tente outra foto.')).toBeInTheDocument()
  })

  it('o endereço da imagem continua podendo ser digitado', async () => {
    const fetchMock = fakeApi()
    const { user, form } = await openNew('news', 'Cadastrar notícia')
    await user.type(within(form).getByLabelText('Ou endereço da imagem'), '/img/feira.jpg')
    expect(within(form).getByRole('img', { name: 'Prévia da imagem' })).toHaveAttribute('src', '/img/feira.jpg')
    await user.click(within(form).getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(lastJson(fetchMock, '/admin/content/news').image).toBe('/img/feira.jpg'))
  })
})

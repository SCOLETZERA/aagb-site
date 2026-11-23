import html from '../index.html?raw'

const page = new DOMParser().parseFromString(html, 'text/html')
const og = (name: string) => page.querySelector(`meta[property="og:${name}"]`)?.getAttribute('content')

describe('prévia do link no WhatsApp e nas redes', () => {
  it('tem título, descrição, tipo, nome do site e idioma', () => {
    expect(og('title')).toBe(page.title)
    expect(og('description')).toBe(page.querySelector('meta[name="description"]')?.getAttribute('content'))
    expect(og('type')).toBe('website')
    expect(og('site_name')).toBe('AAGB')
    expect(og('locale')).toBe('pt_BR')
  })
})

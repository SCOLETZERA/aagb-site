import { documentMaxMb } from './documentLimit'

describe('limite de tamanho dos PDFs no painel', () => {
  it('usa 10 MB por padrão e o valor configurado (4 MB na Vercel)', () => {
    expect(documentMaxMb(undefined)).toBe(10)
    expect(documentMaxMb('')).toBe(10)
    expect(documentMaxMb('4')).toBe(4)
  })

  it('ignora valores inválidos ou acima do limite do servidor', () => {
    expect(documentMaxMb('abc')).toBe(10)
    expect(documentMaxMb('0')).toBe(10)
    expect(documentMaxMb('50')).toBe(10)
  })
})

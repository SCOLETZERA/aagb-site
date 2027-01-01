"""Gera public/figs/*.svg e public/data/ilustra.json a partir de conteudo/ilustracoes.txt.

Uso: python3 -I gerar/ilustracoes.py <icons.json do pacote @iconify-json/noto>
As figuras são do Noto Emoji (Google, licença Apache 2.0). ilustra.json: { palavra: arquivo }.
"""
import json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SAIDA = RAIZ.parent / "frontend/public"
# Lugar de cada figura repetida, em colunas.
COLUNAS = {1: 1, 2: 2, 3: 3, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 3, 10: 5}

# Bandeiras, que o pacote não traz: desenhadas aqui.
PROPRIAS = {
    "bandeira-china": '<rect x="4" y="24" width="120" height="80" rx="6" fill="#de2910"/><path fill="#ffde00" d="M24.0 32.0L26.7 40.3L35.4 40.3L28.4 45.4L31.1 53.7L24.0 48.6L16.9 53.7L19.6 45.4L12.6 40.3L21.3 40.3ZM40.6 34.1L42.5 31.9L41.0 29.4L43.7 30.5L45.6 28.3L45.3 31.2L48.0 32.4L45.2 33.0L44.9 35.9L43.4 33.4ZM48.0 40.6L50.6 39.3L50.2 36.4L52.3 38.5L54.9 37.2L53.5 39.8L55.5 41.9L52.7 41.4L51.3 43.9L50.9 41.1ZM48.2 50.9L51.1 50.8L51.9 48.0L52.9 50.7L55.8 50.6L53.5 52.4L54.5 55.1L52.1 53.5L49.8 55.3L50.6 52.5ZM40.9 57.5L43.6 58.5L45.4 56.3L45.3 59.2L48.0 60.2L45.2 61.0L45.1 63.9L43.5 61.4L40.7 62.2L42.5 59.9Z"/>',
    "bandeira-brasil": '<rect x="4" y="22" width="120" height="84" rx="6" fill="#009c3b"/><path fill="#ffdf00" d="M64 32L114 64L64 96L14 64Z"/><circle cx="64" cy="64" r="21" fill="#002776"/><path fill="none" stroke="#fff" stroke-width="5" d="M44 59Q66 55 83 72"/>',
}


def corpo(d, nome, marca):
    """O desenho, com os ids internos renomeados para duas figuras não se misturarem no mesmo arquivo."""
    if nome in PROPRIAS:
        return PROPRIAS[nome]
    x = d["icons"].get(nome) or d["icons"].get((d.get("aliases", {}).get(nome) or {}).get("parent"))
    if not x:
        return None
    b = x["body"]
    for i, k in enumerate(dict.fromkeys(re.findall(r'id="([^"]+)"', b))):
        b = re.sub(r'(id="|url\(#|href="#)' + re.escape(k) + r'(?=["\)])', lambda m: m[1] + f"{marca}{i}", b)
    if re.search(r"<script|<foreignObject|\son\w+=|https?:|javascript:|<style", b):
        raise SystemExit(f"{nome}: conteúdo inesperado")
    return b


def montar(d, receita):
    partes = [x for y in receita.split("+") for x in ([y.split("*")[0]] * int((y.split("*") + ["1"])[1]))]
    desenhos = {n: corpo(d, n, f"{chr(97 + i)}") for i, n in enumerate(dict.fromkeys(partes))}
    faltam = [n for n, b in desenhos.items() if not b]
    if faltam:
        return None, faltam
    n = len(partes)
    if n == 1:
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">{desenhos[partes[0]]}</svg>', []
    col = COLUNAS[n]
    lin = -(-n // col)
    lado = 128 / max(col, lin)
    topo = (128 - lin * lado) / 2
    defs = "".join(f'<symbol id="s{i}" viewBox="0 0 128 128">{b}</symbol>' for i, b in enumerate(desenhos.values()))
    nomes = list(desenhos)
    usos = ""
    for i, p in enumerate(partes):
        linha, c = divmod(i, col)
        nesta = min(col, n - linha * col)
        x = (128 - nesta * lado) / 2 + c * lado
        usos += f'<use href="#s{nomes.index(p)}" x="{x + 1:.1f}" y="{topo + linha * lado + 1:.1f}" width="{lado - 2:.1f}" height="{lado - 2:.1f}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128"><defs>{defs}</defs>{usos}</svg>', []


def principal(icones):
    d = json.loads(Path(icones).read_text(encoding="utf8"))
    de, erros = {}, []
    (SAIDA / "figs").mkdir(exist_ok=True)
    for l in (RAIZ / "ilustracoes.txt").read_text(encoding="utf8").split("\n"):
        if not l or l[0] == "#":
            continue
        receita, palavras = l.split(": ")
        svg, faltam = montar(d, receita)
        if faltam:
            erros.append(f"não existe: {' '.join(faltam)}")
            continue
        arq = receita.replace("*", "-x").replace("+", "-e-")
        (SAIDA / "figs" / f"{arq}.svg").write_text(svg, encoding="utf8")
        for p in palavras.split():
            if p in de:
                erros.append(f"{p}: duas figuras")
            de[p] = arq
    if erros:
        raise SystemExit("\n".join(erros))
    sobra = {f.stem for f in (SAIDA / "figs").glob("*.svg")} - set(de.values())
    (SAIDA / "data/ilustra.json").write_text(json.dumps(de, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(len(de), "palavras;", len(set(de.values())), "figuras;", sum(f.stat().st_size for f in (SAIDA / "figs").glob("*.svg")) // 1024, "KB;", "sem uso:", sorted(sobra))


if __name__ == "__main__":
    principal(sys.argv[1])

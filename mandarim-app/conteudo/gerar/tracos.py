"""Gera os traços dos caracteres: hanzi/t/NN.json (animação e prática) e hanzi/formas.bin (busca por desenho).

A busca conhece todos os caracteres, inclusive os tradicionais. A animação fica só para os 6.500 caracteres de uso
geral da China (通用规范汉字表, níveis 1 e 2), os do HSK e os de palavras comuns, para o app não pesar demais.

Uso: python3 -I gerar/tracos.py PASTA/hanzi-writer-data PASTA_DAS_FONTES
formas.bin: para cada caractere, do mais para o menos frequente: código (uint16), nº de traços (uint8) e, por traço,
8 pontos (x, y) de 0 a 255, com o caractere centralizado e a proporção mantida.
"""
import json, math, struct, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import APP, HANZI

PONTOS, FATIAS = 8, 128
SAIDA_TRACOS = APP / "public" / "hanzi"


def reamostrar(pts, n):
    """n pontos igualmente espaçados ao longo da linha."""
    passos = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total = sum(passos) or 1
    out, k, andado = [], 0, 0.0
    for i in range(n):
        alvo = total * i / (n - 1)
        while k < len(passos) - 1 and andado + passos[k] < alvo:
            andado += passos[k]
            k += 1
        f = min(1, max(0, (alvo - andado) / (passos[k] or 1))) if passos else 0
        a, b = pts[k], pts[min(k + 1, len(pts) - 1)]
        out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    return out


def normalizar(tracos):
    xs, ys = [p[0] for t in tracos for p in t], [p[1] for t in tracos for p in t]
    lado = max(max(xs) - min(xs), max(ys) - min(ys), 1)
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    q = lambda v: max(0, min(255, round(127.5 + v / lado * 255)))
    return [[(q(x - cx), q(y - cy)) for x, y in t] for t in tracos]


def main():
    fonte, fontes = Path(sys.argv[1]), Path(sys.argv[2])
    freq = {w: i for i, w in reversed(list(enumerate(json.loads((fontes / "_langle_zh/x/freq.json").read_text(encoding="utf8")))))}
    hsk = {c for l in open(APP.parent / "conteudo" / "hsk-oficial.tsv", encoding="utf8") if l[0] != "#" for c in l.split("\t")[1]}
    chars = sorted((p.stem for p in fonte.glob("?.json") if HANZI.match(p.stem)), key=lambda c: (freq.get(c, 10 ** 6) - (10 ** 7 if c in hsk else 0), c))
    tabela = (l.split("\t") for l in (fontes / "hanzi/x/lib/data/tongyong-guifan-2013.txt").read_text(encoding="utf8").splitlines() if l and l[0] != "#")
    gerais = {c for c, n in tabela if int(n) <= 6500}
    comuns = {c for l in (APP / "public/data/dic.txt").read_text(encoding="utf8").split("\n")[1:20000] for c in l.split("\t")[0]}
    animar = hsk | gerais | {c for c in comuns if HANZI.match(c)}
    formas, fatias = bytearray(), {}
    for c in chars:
        d = json.loads((fonte / f"{c}.json").read_text(encoding="utf8"))
        ts = normalizar([reamostrar([(x, 900 - y) for x, y in m], PONTOS) for m in d["medians"]])
        formas += struct.pack("<HB", ord(c), len(ts)) + bytes(v for t in ts for p in t for v in p)
        if c in animar:
            fatias.setdefault(ord(c) % FATIAS, {})[c] = {"s": d["strokes"], "m": d["medians"]}
    (SAIDA_TRACOS / "formas.bin").write_bytes(formas)
    (SAIDA_TRACOS / "t").mkdir(exist_ok=True)
    for n, d in fatias.items():
        (SAIDA_TRACOS / "t" / f"{n}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(len(chars), "caracteres na busca,", sum(map(len, fatias.values())), "com animação, faltam:", "".join(sorted(animar - set(chars)))[:80], "|", f"formas.bin {len(formas) / 1e6:.2f} MB |", f"{sum(f.stat().st_size for f in (SAIDA_TRACOS / 't').iterdir()) / 1e6:.1f} MB em {len(fatias)} fatias")


main()

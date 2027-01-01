"""Gera public/data/memoria.json a partir de conteudo/memoria.txt: as peças, a origem e o truque de cada caractere.

Uso: python3 gerar/memoria.py
Saída: { caractere: [[[peça, nome, [traços]], ...], origem, truque] }. Os traços servem para pintar cada peça de uma cor.
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import CONTEUDO, SAIDA

TRACOS = {}
for f in (SAIDA.parent / "hanzi/t").glob("*.json"):
    for c, d in json.loads(f.read_text(encoding="utf8")).items():
        TRACOS[c] = len(d["s"])
# Formas que só existem como peça.
FORMAS = {g: int(n) for g, n in re.findall(r"(\S)(\d)", "亻2 讠2 宀3 𠂇2 饣3 灬4 丂2 阝2 厶2 冖2 攵4 忄3 钅5 扌3 冫2 疒5 丩2 礻4 彡3 刂2 冂2 ⺮6 勹2 亠2 氵3 犭3 纟3 丷2 匚2 卬4 丿1 巳3 彳3 丨1 丶1 彐3 爫4 豕7 隹8 夂3 戋5 疋5 𠂉2 耂4 ⺧4 覀6 衤5 卩2 糸6 ⻊7 斿9")}


def pecas(c, texto):
    total, seguinte, out = TRACOS[c], 0, []
    for x in filter(None, texto.split("+")):
        g, nome, *n = x.split(":")
        n = n[0] if n else str(TRACOS.get(g) or FORMAS[g])
        if "," in n:
            ts = [int(k) for k in n.split(",")]
        elif n[0] == "-":
            ts = list(range(total + int(n), total))
        else:
            ts = list(range(seguinte, seguinte + int(n)))
            seguinte += int(n)
        out.append([g, nome, ts])
    todos = sorted(k for _, _, ts in out for k in ts)
    parcial = len(out) == 1
    if out and (len(set(todos)) != len(todos) or todos[-1] >= total or (not parcial and todos != list(range(total)))):
        raise SystemExit(f"{c}: as peças têm os traços {todos}, mas o caractere tem {total}")
    return out


def montar():
    saida = {}
    for l in (CONTEUDO / "memoria.txt").read_text(encoding="utf8").split("\n"):
        if not l or l[0] == "#":
            continue
        campos = l.split("|")
        campos += [""] * (4 - len(campos))
        c, ps, origem, truque = campos
        if c in saida or not (origem or truque):
            raise SystemExit(f"{c}: repetido ou sem explicação")
        saida[c] = [pecas(c, ps), origem, truque]
    (SAIDA / "memoria.json").write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print(len(saida), "caracteres;", sum(1 for x in saida.values() if x[1]), "com origem;", sum(1 for x in saida.values() if x[2]), "com truque")


if __name__ == "__main__":
    montar()

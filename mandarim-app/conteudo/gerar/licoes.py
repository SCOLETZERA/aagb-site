"""Gera gramatica.json, livro.json e historias.json a partir dos textos de conteudo/.

Uso: python3 -I gerar/licoes.py PASTA_DAS_FONTES
Formato dos arquivos: veja a primeira linha de gramatica/n1.txt e de livro/n1.txt.
"""
import re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import CONTEUDO, HANZI, gravar, ler_fontes
from texto import Leitor
from vocabulario import ler_mao, ler_oficial

problemas = []


def nomes():
    arq = CONTEUDO / "nomes.txt"
    return [tuple(x.strip() for x in l.split("=", 1)) for l in arq.read_text(encoding="utf8").splitlines() if "=" in l and l[0] != "#"]


def frase(leitor, zh):
    k, p = leitor.ler(zh)
    for h, q in zip(k, p):
        if "?" in q:
            problemas.append(f"sem leitura: {h} em {zh}")
    return ["|".join(k), "|".join(p)]


def lacuna(leitor, linha):
    """'我 ___ 茶 。 | 喝* / 吃 / 看 | Eu bebo chá.' -> frase completa, onde fica a lacuna e as opções erradas."""
    campos = [x.strip() for x in linha.split(" | ")]
    if len(campos) != 3 or campos[0].count("___") != 1:
        problemas.append("lacuna malformada: " + linha)
        return None
    ops = [x.strip() for x in campos[1].split(" / ")]
    certas = [x[:-1].strip() for x in ops if x.endswith("*")]
    erradas = ["".join(leitor.ler(x)[0]) for x in ops if not x.endswith("*")]
    if len(certas) != 1 or len(erradas) < 2 or len(set(erradas)) != len(erradas):
        problemas.append("opções: " + linha)
        return None
    antes, _ = campos[0].split("___")
    k, p = frase(leitor, campos[0].replace("___", f" {certas[0]} "))
    n_certa = len(leitor.ler(certas[0])[0])
    if "".join(leitor.ler(certas[0])[0]) in erradas:
        problemas.append("opção repetida: " + linha)
    return [k, p, len(leitor.ler(antes)[0]), n_certa, erradas, campos[2]]


def par(leitor, linha):
    zh, _, pt = linha.partition(" | ")
    if not pt.strip():
        problemas.append("sem tradução: " + linha)
    return frase(leitor, zh) + [pt.strip()]


def blocos(pasta):
    """Cada '## a | b | c' vira (nível, [campos], [linhas])."""
    for arq in sorted((CONTEUDO / pasta).glob("n*.txt")):
        n, atual = int(re.search(r"\d", arq.stem)[0]), None
        for l in arq.read_text(encoding="utf8").splitlines():
            if l.startswith("## "):
                if atual:
                    yield atual
                atual = (n, [x.strip() for x in l[3:].split(" | ")], [])
            elif l.strip() and not l.startswith("# ") and atual:
                atual[2].append(l.strip())
        if atual:
            yield atual


def gramatica(leitor):
    out = []
    for n, (num, zh, titulo, estrutura), linhas in blocos("gramatica"):
        g = {"id": num, "n": n, "z": zh, "t": titulo, "e": estrutura, "x": [], "a": [], "f": [], "q": []}
        for l in linhas:
            if l[0] == "!":
                g["a"].append(l[1:].strip())
            elif l[0] == "=":
                g["f"].append(par(leitor, l[1:].strip()))
            elif l[0] == "?":
                q = lacuna(leitor, l[1:].strip())
                if q:
                    g["q"].append(q)
            else:
                g["x"].append(l)
        if len(g["f"]) < 3 or len(g["q"]) < 3 or not g["x"]:
            problemas.append("ponto incompleto: " + num)
        out.append(g)
    ids = [g["id"] for g in out]
    assert len(ids) == len(set(ids)), "número repetido na gramática"
    return out


def glosa(leitor, linha):
    """'+ 睡着{shuì zháo} = adormecer' -> [palavra, pinyin, significado]"""
    h, _, t = linha.partition(" = ")
    k, p = leitor.ler(h.strip())
    if not t.strip() or len(k) != 1:
        problemas.append(f"vocabulário: {linha} {k}")
    return ["".join(k), " ".join(p), t.strip()]


def pergunta(linha):
    q, _, ops = linha.partition(" | ")
    ops = [x.strip() for x in ops.split(" / ")]
    certas = [x[:-1] for x in ops if x.endswith("*")]
    if len(certas) != 1 or len(ops) < 3 or not ops[0].endswith("*"):
        problemas.append("compreensão: " + linha)
    return [q.strip(), certas + [x for x in ops if not x.endswith("*")]]


def livro(leitor, pontos):
    out = []
    for n, (num, zh, titulo, objetivo, gram), linhas in blocos("livro"):
        d = {"id": f"{n}-{num}", "n": n, "z": zh, "t": titulo, "o": objetivo,
             "g": [x.strip() for x in gram.split(",")], "c": "", "x": [], "e": [], "v": [], "q": [], "l": []}
        for g in d["g"]:
            if g not in pontos:
                problemas.append(f"gramática {g} não existe ({d['id']})")
        for l in linhas:
            if l[0] == "@":
                d["c"] = l[1:].strip()
            elif l[0] == "*":
                d["e"].append(l[1:].strip())
            elif l[0] == "+":
                d["v"].append(glosa(leitor, l[1:]))
            elif l[0] == "?":
                d["q"].append(pergunta(l[1:].strip()))
            elif l[0] == "~":
                q = lacuna(leitor, l[1:].strip())
                if q:
                    d["l"].append(q)
            elif l.startswith("- "):
                d["x"].append(par(leitor, l[2:]))
            else:
                quem, _, fala = l.partition(": ")
                if not HANZI.match(quem) or len(quem) > 6:
                    problemas.append("fala: " + l)
                d["x"].append(par(leitor, fala) + ["".join(leitor.ler(quem)[0])])
        if not (d["c"] and len(d["x"]) >= 6 and len(d["e"]) >= 4 and len(d["q"]) == 3 and len(d["l"]) == 3):
            problemas.append("lição incompleta: " + d["id"])
        out.append(d)
    return out


def historias(leitor):
    out = []
    for n, (num, zh, titulo, serie, resumo), linhas in blocos("historias"):
        d = {"id": f"{n}-{num}", "n": n, "z": zh, "t": titulo, "s": serie, "r": resumo, "x": [[]], "v": [], "q": []}
        for l in linhas:
            if l == "/":
                d["x"].append([])
            elif l[0] == "+":
                d["v"].append(glosa(leitor, l[1:]))
            elif l[0] == "?":
                d["q"].append(pergunta(l[1:].strip()))
            elif l.startswith("- "):
                d["x"][-1].append(par(leitor, l[2:]))
            else:
                problemas.append("história: " + l)
        if not (len(d["x"]) >= 2 and all(d["x"]) and len(d["q"]) >= 3):
            problemas.append("história incompleta: " + d["id"])
        out.append(d)
    return out


def extras(leitor):
    """Palavras dos textos fora da lista oficial, com significado escrito à mão -> [[palavra, pinyin, significado]]"""
    out = []
    for l in (CONTEUDO / "vocabulario" / "extras.txt").read_text(encoding="utf8").splitlines():
        if l and l[0] != "#":
            for item in l.split("|"):
                h, t = item.split("=", 1)
                out.append([h, leitor.leitura(h), t])
    return out


def dicionario(leitor, textos):
    """Palavras dos textos fora da lista do HSK e sem glosa na própria lição: precisam de explicação ao tocar."""
    oficiais = {e["h"] for e in ler_oficial()} | {h for h, _, _ in ler_mao()}
    faltam = {}
    for onde, frases, glosas in textos:
        for f in frases:
            for h, p in zip(f[0].split("|"), f[1].split("|")):
                if p and h not in oficiais and h not in glosas and h not in leitor.nomes:
                    faltam.setdefault(h, []).append(onde)
    return faltam


def main():
    leitor = Leitor(ler_fontes(sys.argv[1]), ler_oficial(), ler_mao(), nomes())
    gramar = gramatica(leitor)
    licoes = livro(leitor, {g["id"] for g in gramar})
    contos = historias(leitor)
    gravar("gramatica.json", gramar)
    gravar("livro.json", licoes)
    gravar("historias.json", contos)
    print(len(gramar), "pontos de gramática,", len(licoes), "lições,", len(contos), "histórias")
    print("PROBLEMAS:", *problemas, sep="\n")
    if "--avisos" in sys.argv:
        print("AVISOS")
        for h, v in leitor.avisos.items():
            print(h, v, end=" · ")
    mais = extras(leitor)
    textos = [("livro " + d["id"], d["x"] + [[q[0], q[1]] for q in d["l"]], {v[0] for v in d["v"]}) for d in licoes]
    textos += [("conto " + d["id"], [f for pag in d["x"] for f in pag], {v[0] for v in d["v"]}) for d in contos]
    textos += [("gram " + g["id"], g["f"] + [[q[0], q[1]] for q in g["q"]], set()) for g in gramar]
    faltam = {h: v for h, v in dicionario(leitor, textos).items() if h not in {x[0] for x in mais}}
    gravar("extras.json", mais)
    print("\nSEM GLOSA", len(faltam))
    if "--avisos" in sys.argv:
        print(" · ".join(f"{h} ({v[0]})" for h, v in faltam.items()))


if __name__ == "__main__":
    main()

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


def nivel_das_palavras():
    n = {h: 1 for h, _, _ in ler_mao()}
    for e in ler_oficial():
        n[e["h"]] = min(n.get(e["h"], 9), e["n"])
    return n


def main():
    leitor = Leitor(ler_fontes(sys.argv[1]), ler_oficial(), ler_mao(), nomes())
    gramar = gramatica(leitor)
    gravar("gramatica.json", gramar)
    print(len(gramar), "pontos de gramática")
    print("\n".join(problemas))
    if "--avisos" in sys.argv:
        for h, v in leitor.avisos.items():
            print(h, v, end=" · ")
    return gramar


if __name__ == "__main__":
    main()

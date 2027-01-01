"""Gera public/data/hsk.json: as unidades de vocabulário do HSK 1 ao 9 com frases.

Uso: python3 -I gerar/vocabulario.py PASTA_DAS_FONTES TRADUCOES_AUTOMATICAS.json
Fontes abertas (npm pack, cada uma extraída em PASTA/nome/x): cedict-json, _langle_zh, hsk-sentences-audio.
Os significados em português vêm de conteudo/vocabulario/*.txt, escritos à mão.
"""
import json, re, sys
from collections import Counter, OrderedDict, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import APP, CONTEUDO, Silabas, alinhar, gravar, ler_fontes
from frases import corrigir, escolher, ler_frases, ler_pt
from ptbr import SUSPEITO, brasil
from texto import Leitor

CLASSES = {"动": "v", "名": "s", "形": "adj", "副": "adv", "代": "pron", "数": "num", "量": "cl", "介": "prep", "连": "conj",
           "助": "part", "叹": "interj", "拟声": "onom", "前缀": "pref", "后缀": "suf", "数量": "num", "短语": "expr"}
TAM = 10


def ler_oficial():
    linhas = Path(CONTEUDO, "hsk-oficial.tsv").read_text(encoding="utf8").splitlines()
    out = []
    for l in linhas:
        if l and l[0] != "#":
            n, h, p, c = l.split("\t")
            out.append({"n": int(n), "h": h, "p": p, "c": [CLASSES[x] for x in c.split("、") if x in CLASSES]})
    return out


def ler_mao():
    """Palavras das unidades u1–u32, escritas em src/data.js."""
    js = (APP / "src" / "data.js").read_text(encoding="utf8")
    return [m.groups() for m in re.finditer(r'W\("([^"]+)","([^"]+)","([^"]+)"\)', js)]


def ler_nomes():
    arq = CONTEUDO / "nomes.txt"
    return [tuple(x.strip() for x in l.split("=", 1)) for l in arq.read_text(encoding="utf8").splitlines() if "=" in l and l[0] != "#"]


def ler_significados():
    """{(nível, palavra, pinyin ou ''): significado} e as unidades temáticas [(nível, ícone, título, descrição, [chaves])]."""
    sig, unidades = {}, []
    for arq in sorted((CONTEUDO / "vocabulario").glob("nivel*.txt")):
        n = int(re.search(r"\d", arq.stem)[0])
        for l in arq.read_text(encoding="utf8").splitlines():
            if l.startswith("#"):
                _, icone, titulo, desc = [x.strip() for x in l[1:].split("|")]
                unidades.append((n, icone, titulo, desc, []))
                continue
            for item in filter(None, l.split("|")):
                chave, t = item.split("=", 1)
                m = re.fullmatch(r"(.+?)(?:\((.+)\))?", chave)
                k = (n, m[1], m[2] or "")
                assert k not in sig, k
                sig[k] = t.strip()
                if unidades and unidades[-1][0] == n:
                    unidades[-1][4].append(k)
    return sig, unidades


def montar():
    fontes = Path(sys.argv[1])
    cedict = ler_fontes(fontes)
    sil = Silabas(cedict)
    freq = {w: i for i, w in reversed(list(enumerate(json.loads((fontes / "_langle_zh/x/freq.json").read_text(encoding="utf8")))))}
    oficial, sig, tematicas = ler_oficial(), *ler_significados()
    mao = ler_mao()
    na_mao = {h for h, _, _ in mao}
    vezes = Counter(e["h"] for e in oficial)
    palavras, faltam = {}, []
    for e in oficial:
        k = (e["n"], e["h"], e["p"] if vezes[e["h"]] > 1 else "")
        t = sig.pop(k, None)
        if t is None:
            if e["h"] not in na_mao:
                faltam.append(k)
            continue
        p = sil.separar(e["h"], e["p"]) or e["p"]
        assert alinhar(e["h"], p), (e["h"], p)
        palavras[k] = {"h": e["h"], "p": p, "t": t, "n": e["n"], "c": "/".join(OrderedDict.fromkeys(e["c"]))}
    print("sem significado:", faltam[:20], len(faltam), "| sobrando:", list(sig)[:20], len(sig))

    unidades = []  # {s: seção, i: ícone, t: título, d: descrição, w: [palavras]}
    usadas = set()
    for n, icone, titulo, desc, chaves in tematicas:
        unidades.append({"s": f"v{n}", "i": icone, "t": titulo, "d": desc, "w": [palavras[k] for k in chaves]})
        usadas.update(chaves)
    resto = defaultdict(list)
    for k, w in palavras.items():
        if k not in usadas:
            resto[w["n"]].append(w)
    for n in sorted(resto):
        ws = sorted(resto[n], key=lambda w: freq.get(w["h"], 10 ** 6))
        partes = [(f"v{n}", ws)] if n < 7 else [(f"v7{x}", ws[i * len(ws) // 3:(i + 1) * len(ws) // 3]) for i, x in enumerate("abc")]
        for sec, lista in partes:
            unidades += [dict(u, s=sec) for u in familias(lista)]
    return unidades, mao, sil


def familias(ws):
    """Unidades de 10 palavras: cada palavra frequente traz até 3 outras do nível com um caractere em comum."""
    livres = OrderedDict((id(w), w) for w in ws)
    por_char = defaultdict(list)
    for w in ws:
        for c in dict.fromkeys(w["h"]):
            por_char[c].append(w)
    out = []
    while livres:
        u, chaves = [], []

        def cabe(w):
            return id(w) in livres and all(x["h"] != w["h"] and x["t"] != w["t"] for x in u)

        while len(u) < TAM and livres:
            semente = next((w for w in livres.values() if cabe(w)), None)
            if not semente:
                break
            vaga = min(3, TAM - len(u) - 1)
            grupos = {c: [w for w in por_char[c] if w is not semente and cabe(w)][:vaga] for c in dict.fromkeys(semente["h"])}
            c = max(grupos, key=lambda c: len(grupos[c]))
            chaves.append(c)
            for w in [semente] + grupos[c]:
                if cabe(w):
                    u.append(w)
                    del livres[id(w)]
        out.append({"i": chaves[0], "t": " · ".join(list(dict.fromkeys(chaves))[:5]), "d": ", ".join(w["h"] for w in u[:4]), "w": u})
    # a última unidade pode ficar pequena demais para os exercícios: junta com a anterior
    if len(out) > 1 and len(out[-1]["w"]) < 5:
        for w in out.pop()["w"]:
            next(u for u in reversed(out) if len(u["w"]) < TAM + 2 and all(x["h"] != w["h"] and x["t"] != w["t"] for x in u["w"]))["w"].append(w)
    return out


def frase_json(f, pt, auto):
    """[palavras, pinyin, português, nível, 1 se a tradução é automática]; palavras e pinyin separados por |."""
    return [f["h"], "|".join(f["k"]), f["p"], *traduzir(f, pt, auto)]


def traduzir(f, pt, auto):
    return [pt[f["id"]]] if f["id"] in pt else [brasil(auto[f["en"]]), 1]


def main():
    us, mao, sil = montar()
    pt, auto = ler_pt("pt.tsv"), json.loads(Path(sys.argv[2]).read_text(encoding="utf8"))
    ruins = {l.split()[0] for l in (CONTEUDO / "frases" / "descartar.txt").read_text(encoding="utf8").splitlines() if l and l[0] != "#"}
    frases = ler_frases(sys.argv[1], ruins)
    pt.update(corrigir(frases, Leitor(ler_fontes(sys.argv[1]), ler_oficial(), mao, ler_nomes())))
    banco = [f for f in frases if f["id"] in pt or not SUSPEITO.search(brasil(auto[f["en"]]))]
    escolher(us, banco, {h for h, _, _ in mao}, preferidas=pt)
    saida = [{"s": u["s"], "i": u["i"], "t": u["t"], "d": u["d"], "w": [[w["h"], w["p"], w["t"], w["n"], w["c"]] for w in u["w"]],
              "f": [frase_json(f, pt, auto) for f in u["f"]]} for u in us]
    gravar("hsk.json", {"u": saida})
    gravar("exemplos.json", [[*frase_json(f, pt, auto)[:4], f["n"], 0 if f["id"] in pt else 1] for f in sorted(banco, key=lambda f: (f["n"], len(f["h"])))])
    faltam = [f["id"] for u in us if u["s"] in ("v1", "v2", "v3", "v4") for f in u["f"] if f["id"] not in pt]
    print("unidades:", len(us), "palavras:", sum(len(u["w"]) for u in us), "frases:", sum(len(u["f"]) for u in us), "sem tradução à mão até o HSK 4:", faltam)


if __name__ == "__main__":
    main()

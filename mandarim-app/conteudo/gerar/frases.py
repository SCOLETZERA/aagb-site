"""Escolhe as frases de cada unidade e prepara o banco de frases de exemplo.

Fonte: hsk-sentences-audio (CC BY-SA 4.0), frases graduadas com palavras já separadas.
As traduções vêm de frases/pt.tsv (à mão) ou, na falta, de tradução automática revisada por regras.
As frases forçadas ou com erro foram reescritas em frases/corrigir.tsv.
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import CONTEUDO, HANZI, sem_tom

PONTOS = {"，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "…": "…", "—": "—"}
NUMERAIS = set("一二三四五六七八九十百千万两几半")


def ler_frases(fontes, descartar=()):
    d = json.loads(Path(fontes, "hsk-sentences-audio/x/data/sentences.json").read_text(encoding="utf8"))
    out = []
    for x in d:
        if x["id"] in descartar or not x["tokens"]:
            continue
        ts = [t["word"] for t in x["tokens"]]
        out.append({"id": x["id"], "h": x["chinese"], "k": ts, "p": pinyin_com_pontos(x["chinese"], x["tokens"]),
                    "en": x["translation"]["en"], "n": x["exam_vocab_level_2025"] or 8})
    return out


def pinyin_com_pontos(frase, tokens):
    """Junta o pinyin das palavras e põe a pontuação da frase no lugar."""
    partes, i = [], 0
    for t in tokens:
        j = frase.index(t["word"], i)
        for c in frase[i:j]:
            if c in PONTOS and partes:
                partes[-1] += PONTOS[c]
        partes.append(t["pinyin"])
        i = j + len(t["word"])
    for c in frase[i:]:
        if c in PONTOS and partes:
            partes[-1] += PONTOS[c]
    p = " ".join(partes)
    return p[:1].upper() + p[1:]


def corrigir(frases, leitor):
    """Troca as frases reescritas em frases/corrigir.tsv e devolve as traduções delas: {id: português}."""
    novas = ler_pt("corrigir.tsv")
    por_id = {f["id"]: f for f in frases}
    pt = {}
    for i, l in novas.items():
        zh, pt[i] = l.split("\t")
        ks, ps = leitor.ler(zh)
        assert "?" not in ps, (i, zh)
        ts = [{"word": k, "pinyin": p} for k, p in zip(ks, ps) if p]
        h = "".join(ks)
        por_id[i].update(h=h, k=[t["word"] for t in ts], p=pinyin_com_pontos(h, ts))
    return pt


def conhecida(tok, sabidas):
    """Palavra já vista, ou montada só com palavras já vistas (一个, 不能, 三十)."""
    if tok in sabidas or not HANZI.search(tok):
        return True
    ok = [True] + [False] * len(tok)
    for j in range(1, len(tok) + 1):
        ok[j] = any(ok[i] and (tok[i:j] in sabidas or tok[i:j] in NUMERAIS) for i in range(j))
    return ok[-1]


def escolher(unidades, frases, sabidas, quantas=3, preferidas=()):
    """Marca em cada unidade a lista 'f': frases curtas, com as palavras da unidade e o mínimo de palavras novas.

    preferidas: ids das frases já traduzidas à mão.
    """
    por_palavra, livres = {}, {f["id"]: f for f in frases}
    for f in frases:
        for t in set(f["k"]):
            por_palavra.setdefault(t, []).append(f)
    sabidas = set(sabidas)
    for u in unidades:
        alvo = {w["h"] for w in u["w"]}
        sabidas |= alvo
        nivel = min(7, max(w["n"] for w in u["w"]))
        cand = {f["id"]: f for w in u["w"] for f in por_palavra.get(w["h"], []) if f["id"] in livres}
        novas = {i: sum(not conhecida(t, sabidas) for t in f["k"]) for i, f in cand.items()}
        escolhidas, cobertas = [], set()
        while cand and len(escolhidas) < quantas:
            def nota(f):
                n = len(set(f["k"]) & (alvo - cobertas))
                tam = len(f["h"])
                return 4 * n - 2.5 * novas[f["id"]] - 0.25 * max(0, tam - 12) - 1.5 * (len(f["k"]) < 3) - 2 * max(0, f["n"] - nivel) + 2.5 * (f["id"] in preferidas), f["id"]
            m = max(cand.values(), key=nota)
            if not set(m["k"]) & (alvo - cobertas) and len(escolhidas) >= 1 and len(cobertas) < len(alvo):
                resto = [f for f in cand.values() if set(f["k"]) & (alvo - cobertas)]
                if resto:
                    m = max(resto, key=nota)
            escolhidas.append(m)
            cobertas |= set(m["k"]) & alvo
            del cand[m["id"]], livres[m["id"]]
        u["f"] = escolhidas
        u["cobertas"] = cobertas
        u["novas"] = [novas[f["id"]] for f in escolhidas]
    return unidades


def ler_pt(nome):
    arq = CONTEUDO / "frases" / nome
    return dict(l.split("\t", 1) for l in arq.read_text(encoding="utf8").splitlines() if "\t" in l and l[0] != "#") if arq.exists() else {}

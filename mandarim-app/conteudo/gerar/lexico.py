"""Confere, com o corretor ortográfico do português do Brasil, quais palavras das traduções automáticas existem.

Uso: python3 gerar/lexico.py PASTA_DO_SPYLLS PASTA/dictionary-pt/index traducoes.json lexico.json
(spylls, do PyPI; dictionary-pt, do npm. Só servem para conferir: nada deles vai para o app.)
"""
import json, re, sys
from multiprocessing import Pool

sys.path.insert(0, sys.argv[1])
from spylls.hunspell import Dictionary

corretor = Dictionary.from_files(sys.argv[2])


def confere(w):
    return w if corretor.lookup(w) else None


if __name__ == "__main__":
    palavras = sorted({w for t in json.load(open(sys.argv[3], encoding="utf8")).values() for w in re.findall(r"[a-zà-ÿ]+", t.lower()) if len(w) > 1})
    with Pool(4) as p:
        certas = [w for w in p.map(confere, palavras, chunksize=500) if w]
    json.dump(certas, open(sys.argv[4], "w", encoding="utf8"), ensure_ascii=False)
    print(len(palavras), "palavras,", len(certas), "no dicionário do português")

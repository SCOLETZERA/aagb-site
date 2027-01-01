"""Gera o que o app precisa para falar e ensinar cada sílaba:
  data/pinyin.json   sílaba -> caractere de exemplo para cada um dos 4 tons, com significado
  src/homofonos.js   caractere com mais de uma leitura -> outro caractere que só tem aquele som (para a voz não errar)

Uso: python3 -I gerar/som.py PASTA_DAS_FONTES
"""
import json, re, sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import APP, CONTEUDO, HANZI, SAIDA, gravar, ler_fontes, marcar

fontes = Path(sys.argv[1])
freq = {w: i for i, w in reversed(list(enumerate(json.loads((fontes / "_langle_zh/x/freq.json").read_text(encoding="utf8")))))}
leituras, nomes = defaultdict(set), defaultdict(set)
peso = defaultdict(lambda: defaultdict(float))  # caractere -> leitura -> quanto aparece nas palavras
for t, s, p, en in ler_fontes(fontes):
    if s in freq and len(p.split()) == len(s):
        for c, x in zip(s, p.lower().replace("u:", "ü").split()):
            peso[c][x] += 1 / (freq[s] + 30)
    if len(s) != 1 or not HANZI.match(s) or not re.fullmatch(r"[A-Za-z:]+[1-5]", p):
        continue
    x = p.lower().replace("u:", "ü")
    # leituras que são só variante antiga, sobrenome ou som de outra região não contam como "outra leitura"
    fraca = all(re.match(r"(old |Japanese |archaic )?variant of|surname|see |used in|\(archaic\)|\(old\)|\(literary\)|\(dialect\)|\(Cantonese\)", g) for g in en)
    (nomes if p[0].isupper() or fraca else leituras)[s].add(x)
for s in nomes:
    if s not in leituras:
        leituras[s] = nomes[s]

hsk = json.loads((SAIDA / "hsk.json").read_text(encoding="utf8"))
palavras = {}  # (caractere, sílaba com acento) -> (nível, significado)
for u in hsk["u"]:
    for h, p, t, n, _ in u["w"]:
        if len(h) == 1:
            palavras.setdefault((h, p.lower()), (n, t))
js = (APP / "src" / "data.js").read_text(encoding="utf8")
for h, p, t in re.findall(r'W\("([^"]+)","([^"]+)","([^"]+)"\)', js):
    if len(h) == 1:
        palavras.setdefault((h, p.lower()), (1, t))
significado = {}
for (h, p), (n, t) in palavras.items():
    significado[h, p] = (n, t)
extras = dict(x.split("=", 1) for l in Path(CONTEUDO, "pinyin-exemplos.txt").read_text(encoding="utf8").splitlines() if l[0] != "#" for x in l.split("|"))
gravadas = json.loads((APP / "public" / "audio" / "manifest.json").read_text(encoding="utf8"))


# Frequência de cada caractere, somando as palavras em que ele aparece.
uso = defaultdict(float)
for w, r in freq.items():
    for c in w:
        uso[c] += 1 / (r + 30)
ordem = {c: i for i, c in enumerate(sorted(uso, key=uso.get, reverse=True))}
EVITAR = set("肏屄屌尻奸淫娼妓婊膣嫖")
COMUM = 2600


def acento(num):
    return marcar(num)


def principal(c, num):
    """A leitura é, de longe, a mais usada desse caractere?"""
    return peso[c][num] >= 0.55 * sum(peso[c].values())


# sílaba com número -> caracteres que só têm essa leitura, do melhor para o pior
unicos = defaultdict(list)
for c, ls in leituras.items():
    if len(ls) == 1 and c in freq:
        num = next(iter(ls))
        if c not in EVITAR:
            unicos[num].append((ordem[c] + (0 if (c, acento(num)) in significado else 400), ordem[c], c))
for v in unicos.values():
    v.sort()

tabela = defaultdict(lambda: ["", "", "", ""])
exemplos = defaultdict(list)
for num, v in unicos.items():
    for _, _, c in v:
        exemplos[num].append(c)
for (c, p) in significado:
    num = next((x for x in leituras.get(c, ()) if acento(x) == p), None)
    if num and c not in exemplos[num] and c not in EVITAR and principal(c, num):
        exemplos[num].append(c)
for num, cs in exemplos.items():
    if num[-1] == "5":
        continue
    candidatos = []
    for c in cs:
        n, s = significado.get((c, acento(num)), (2 if ordem.get(c, 9999) < 1200 else 5 if ordem.get(c, 9999) < 2500 else 8, extras.get(c, "")))
        if s:
            candidatos.append((n, ordem.get(c, 10 ** 6), f"{c}|{s}"))
    if candidatos:
        tabela[num[:-1]][int(num[-1]) - 1] = min(candidatos)[2]
validas = {k: v for k, v in tabela.items() if any(v) and not re.fullmatch(r"m|n|ng|hm|hng|r|ê|yo|o|lo|ei|fiao|dia|nia|kei|zhei|eng|dei|nou|pia|den|nun|cei|sei|tei|rua|nin|te|lüan|lün|biang|chua|cen", k) or k in ("o", "ei", "dei", "nin", "te", "cen", "den", "nou", "lo", "yo", "dia", "chua", "eng")}
dicas, bloco = {"i": {}, "f": {}, "t": {}}, None
for l in Path(CONTEUDO, "pinyin.txt").read_text(encoding="utf8").splitlines():
    if l.startswith("# ["):
        bloco = dicas[l[3]]
    elif l.strip() and l[0] != "#":
        a, b, c = (x.strip() for x in (l + " | ").split("|")[:3])
        bloco[a] = [b, c]
gravar("pinyin.json", {"s": dict(sorted(validas.items())), **dicas})
print(len(validas), "sílabas;", sum(bool(x) for v in validas.values() for x in v), "sons com exemplo")

# ---------------------------------------------------------------- homófonos
homo, sem = {}, []
for (c, p) in sorted(palavras):
    if len(leituras.get(c, ())) < 2:
        continue
    num = next((x for x in leituras[c] if acento(x) == p), None)
    if not num:
        continue
    opcoes = [x[2] for x in unicos.get(num, []) if x[1] < COMUM]
    if num[-1] == "5" or not opcoes:
        sem.append(f"{c} {p}")
        continue
    com_voz = [x for x in opcoes if x in gravadas]
    homo[f"{c} {p}"] = (com_voz or opcoes)[0]
texto = ("// Gerado por conteudo/gerar/som.py. Caracteres com mais de uma leitura, lidos sozinhos: a voz fala no lugar deles\n"
         "// um caractere que só tem aquele som, para não trocar 长 cháng por 长 zhǎng.\n"
         "export const HOMOFONOS = " + json.dumps(homo, ensure_ascii=False, separators=(",", ":")) + ";\n")
(APP / "src" / "homofonos.js").write_text(texto, encoding="utf8")
print(len(homo), "homófonos; sem substituto:", " ".join(sem))

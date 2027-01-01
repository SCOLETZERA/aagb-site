"""Gera o dicionário do app: public/data/dic.txt (palavras) e caracteres.txt (radical, traços, componentes).

Uso: python3 -I gerar/dicionario.py PASTA_DAS_FONTES --listar pedidos.json [traducoes.json]      textos em inglês a traduzir
     python3 -I gerar/dicionario.py PASTA_DAS_FONTES traducoes.json lexico.json [duvidas.tsv]   monta os arquivos
Fontes abertas (npm pack, extraídas em PASTA/nome/x): cedict-json (CC-CEDICT), _langle_zh (frequência),
unicode-han-radical-stroke (Unihan) e hanzi (decomposição). Os significados do HSK e dos textos do app são
escritos à mão (conteudo/vocabulario e dicionario.txt). Os demais vêm de dois arquivos, no formato "palavra pinyin=significado":
  dicionario-revisado.txt  lidos um a um e corrigidos quando preciso; sem marca
  dicionario-maquina.txt   tradução automática melhorada (Firefox + Wikcionário + WordNet), ainda não lida; leva a marca "~"
O que não estiver em nenhum deles é montado na hora a partir de traducoes.json, também com "~".
"""
import json, re, sys
from collections import OrderedDict, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import CONTEUDO, HANZI, SAIDA, gravar, ler_fontes, marcar, sem_tom
from ptbr import brasil

LIMITE = 90000          # quantas palavras da lista de frequência entram
MAX_SENTIDOS = 6

ROTULOS = {
    "idiom": "expressão", "coll.": "coloquial", "bound form": "em compostos", "literary": "literário", "fig.": "fig.",
    "Tw": "Taiwan", "dialect": "dialeto", "slang": "gíria", "loanword": "estrangeirismo", "old": "antigo", "computing": "informática",
    "math.": "matemática", "onom.": "onomatopeia", "archaic": "arcaico", "medicine": "medicina", "sports": "esporte",
    "Internet slang": "gíria da internet", "TCM": "medicina chinesa", "botany": "botânica", "physics": "física", "Buddhism": "budismo",
    "military": "militar", "name": "nome", "chemistry": "química", "derog.": "pejorativo", "linguistics": "linguística",
    "anatomy": "anatomia", "finance": "finanças", "music": "música", "law": "direito", "used in place names": "em nomes de lugares",
    "zoology": "zoologia", "geology": "geologia", "neologism": "neologismo", "lit.": "lit.", "astronomy": "astronomia",
    "lit. and fig.": "lit. e fig.", "polite": "polido", "biology": "biologia", "formal": "formal", "honorific": "honorífico",
    "HK": "Hong Kong", "economics": "economia", "electronics": "eletrônica", "gaming": "jogos", "Cantonese": "cantonês",
    "textiles": "têxtil", "pharmacology": "farmacologia", "attributive": "atributivo", "PRC": "China", "agriculture": "agricultura",
    "jocular": "brincadeira", "esp.": "esp.", "Internet": "internet", "meteorology": "meteorologia", "aviation": "aviação",
    "arch.": "arcaico", "tree": "árvore", "theater": "teatro", "statistics": "estatística", "suffix": "sufixo", "prefix": "prefixo",
    "photography": "fotografia", "mining": "mineração", "Tw, HK": "Taiwan e Hong Kong", "phonetic": "fonético", "classical": "clássico",
    "geometry": "geometria", "baseball": "beisebol", "euphemism": "eufemismo", "saying": "ditado", "courteous": "cortês",
    "vulgar": "vulgar", "mineralogy": "mineralogia", "biochemistry": "bioquímica", "political": "política", "basketball": "basquete",
    "historical": "histórico", "electricity": "eletricidade", "soccer": "futebol", "Catholicism": "catolicismo", "genetics": "genética",
    "immunology": "imunologia", "martial arts": "artes marciais", "psychology": "psicologia", "religion": "religião",
    "mahjong": "mahjong", "physiology": "fisiologia", "printing": "impressão", "ACG": "anime e jogos", "Daoism": "taoismo",
    "philosophy": "filosofia", "accounting": "contabilidade", "architecture": "arquitetura", "humble": "humilde",
    "Beijing dialect": "dialeto de Pequim", "Christianity": "cristianismo", "proverb": "provérbio", "electrical": "elétrica",
    "used in names": "em nomes", "used in female names": "em nomes femininos", "bird species of China": "ave da China",
    "mathematics": "matemática", "idiom from Mencius": "expressão de Mêncio", "interjection": "interjeição", "sport": "esporte",
    "informal": "informal", "written": "escrito", "spoken": "falado", "respectful": "respeitoso", "food": "comida", "cooking": "culinária",
}
REF = r"[\u3400-\u9fff\U00020000-\U0003ffff·，○]+(?:\|[\u3400-\u9fff\U00020000-\U0003ffff·，○]+)?(?:\[\[?[^\]]*\]\]?)?"
REFS = rf"{REF}(?:(?:, | and | or |,|/){REF})*"
MODELOS = [
    (r"(?:see also|see)", "ver {}"), (r"(?:popular |\(old\) |old |archaic |ancient |nonstandard |simplified |Taiwan |\(Tw\) )?variant of", "variante de {}"),
    (r"erhua (?:variant|form) of", "forma com 儿 de {}"), (r"used in", "usado em {}"), (r"(?:\(Tw\) )?abbr\. (?:for|to|of)", "abreviação de {}"),
    (r"also written", "também se escreve {}"), (r"(?:same as|equivalent to|equivalent of)", "o mesmo que {}"),
    (r"(?:also called|also known as|also|aka)", "também chamado {}"), (r"(?:Mandarin equivalent:|cf\.)", "compare: {}"),
]


def simples(ref):
    """'自動取款機|自动取款机[zi4…]' -> '自动取款机'"""
    return re.sub(r"\[.*", "", ref.split("|")[-1])


def refs(texto):
    return "、".join(OrderedDict.fromkeys(simples(r) for r in re.findall(REF, texto)))


def analisar(en):
    """Glosas de um verbete -> ([(prefixo, tipo, núcleo, sufixo)], [classificadores]). tipo: pronto | v (verbo) | n."""
    out, cl = [], []
    for g in en:
        g = g.strip()
        if g.startswith("CL:"):
            cl += [simples(r) for r in re.findall(REF, g)]
            continue
        if re.match(r"(Taiwan pr\.|Japanese|also pr\.|old pr\.|pr\. \[)", g):
            continue
        m = re.fullmatch(r"surname (.+)", g)
        if m:
            out.append(("", "pronto", "sobrenome " + m[1], ""))
            continue
        for padrao, modelo in MODELOS:
            m = re.match(rf"{padrao} ({REFS})(.*)$", g)
            if m:
                out.append(("", "pronto", modelo.format(refs(m[1])), ""))
                resto = re.sub(r"^[,;:\s]+", "", m[2])
                if len(resto) > 2 and not HANZI.search(resto) and resto[0] != "(":
                    out += analisar([resto])[0]
                break
        else:
            g = re.sub(rf"\s*\((?:abbr\. (?:to|for|of)|variant of|also written|see|cf\.|erhua variant of|same as|used in)? ?{REFS}\)", "", g)
            g = re.sub(rf"\s*{REF}", "", g)
            g = re.sub(r"\s*\[[^\]]*\]", "", g)
            g = re.sub(r"\(\s*\)", "", g).strip(" ,;")
            for parte in re.split(r";\s+(?![^(]*\))", g):
                if parte:
                    out.append(nucleo(parte.strip()))
    vistos, unicos = set(), []
    for x in out:
        if x not in vistos and x[2]:
            vistos.add(x)
            unicos.append(x)
    return unicos[:MAX_SENTIDOS], list(OrderedDict.fromkeys(cl))[:3]


def nucleo(g):
    pre, suf = [], []
    while True:
        m = re.match(r"\(([^()]*)\)\s*(.+)", g)
        if m and m[1] in ROTULOS:
            pre.append(f"({ROTULOS[m[1]]})")
            g = m[2]
            continue
        m = re.match(r"(lit|fig)\. (.+)", g)
        if m:
            pre.append(m[1] + ".")
            g = m[2]
            continue
        m = re.match(r"(.+?)\s*\(([^()]*)\)$", g)
        if m and m[2] in ROTULOS:
            suf.insert(0, f"({ROTULOS[m[2]]})")
            g = m[1]
            continue
        break
    for a, b in ((r"\bsb's\b", "someone's"), (r"\bsb\b", "someone"), (r"\bsth's\b", "something's"), (r"\bsth\b", "something"),
                 (r"\besp\. ", "especially "), (r"\busu\. ", "usually "), (r"\bsmb\b", "someone"), (r"\betc\b(?!\.)", "etc.")):
        g = re.sub(a, b, g)
    m = re.match(r"to (?!be$)(.+)", g)
    return (" ".join(pre), "v" if m else "n", m[1] if m else g, " ".join(suf))


def pedido(tipo, x):
    """Texto que vai para o tradutor. Verbo ganha uma frase de apoio; nome é dobrado, o que dá uma tradução mais limpa."""
    if tipo == "v":
        return f"He likes to {x}."
    return x if len(x.split()) > 7 else f"{x}; {x}"


OUTRAS = ["This is a {}.", "It is very {}.", "The {} is here."]


def copiada(pt, en):
    """O tradutor devolveu a palavra em inglês sem traduzir?"""
    return pt.lower() == en.lower()


def outra_tentativa(x, tr):
    for modelo in OUTRAS:
        r = tr.get(modelo.format(x), "")
        m = re.match(r"(?:(?:Isto|Isso|Este|Esta|Esse|Essa|Ele|Ela)\s+)?(?:É|está)\s+(?:um|uma|uns|umas|o|a|muito|bastante)?\s*(.+?)\.?$", r, re.I) or re.match(r"(?:O|A|Os|As)\s+(.+?)\s+(?:está|estão|é)\b", r)
        if m and not copiada(m[1], x) and len(m[1]) > 1:
            return m[1]
    return ""


def grupo(sentidos):
    """Nomes e adjetivos do mesmo verbete traduzidos juntos: um dá contexto ao outro."""
    ns = [x for _, t, x, _ in sentidos if t == "n"]
    return "; ".join(ns) if 2 <= len(ns) and all(len(x.split()) <= 6 and ";" not in x for x in ns) else None


def minuscula(pt, en):
    if pt[:1].isupper() and not en[:1].isupper() and not pt[:2].isupper():
        return pt[0].lower() + pt[1:]
    return pt


def limpar(pt, en):
    pt = re.sub(r"\s*\((?:tradução|em inglês|inglês)\)", "", pt)
    pt = brasil(pt.strip().strip("“”\"'").rstrip(".,; ").strip())
    return re.sub(r"\s+", " ", minuscula(pt, en))


PALAVRA_PT = re.compile(r"[a-zà-ÿ]+(?:-[a-zà-ÿ]+)*", re.I)
LEXICO = set()      # palavras que existem em português


def aprender_lexico(arquivo):
    """Palavras aprovadas pelo corretor ortográfico (lexico.py) e as que aparecem nos textos escritos à mão."""
    LEXICO.update(json.loads(Path(arquivo).read_text(encoding="utf8")))
    for arq in [*CONTEUDO.glob("vocabulario/*.txt"), *CONTEUDO.glob("gramatica/*.txt"), *CONTEUDO.glob("livro/*.txt"), *CONTEUDO.glob("historias/*.txt"),
                CONTEUDO / "frases/pt.tsv", CONTEUDO / "pinyin-exemplos.txt", CONTEUDO / "pinyin.txt", CONTEUDO / "palavras-iguais.txt"]:
        LEXICO.update(w.lower() for w in PALAVRA_PT.findall(arq.read_text(encoding="utf8")))


def nota(pt):
    """0 = tem palavra que não existe em português; 3 = todas existem."""
    ps = [w.lower() for w in PALAVRA_PT.findall(re.sub(r"\([^)]*\)", "", pt)) if len(w) > 1]
    return 3 if all(w in LEXICO or all(x in LEXICO or len(x) < 2 for x in w.split("-")) for w in ps) else 0


def traduzir(sentidos, tr, nome=False):
    """[(pré, tipo, núcleo, suf)] -> [(significado em português, nota)]. nome: nome próprio, sem conferir o léxico."""
    juntos = {}
    g = grupo(sentidos)
    if g:
        a, b = [x for _, t, x, _ in sentidos if t == "n"], [y.strip() for y in tr.get(g, "").split(";")]
        if len(a) == len(b) and all(b):
            juntos = dict(zip(a, b))
    out = []
    for pre, t, x, suf in sentidos:
        if t == "pronto":
            pt, n = x, 3
        elif t == "v":
            r = tr.get(pedido(t, x), "")
            m = re.match(r"(?:Ele|Ela)?\s*(?:gosta|adora|gostava)\s+(?:de\s+)?(.+)", r, re.I)
            pt = limpar(m[1] if m else re.sub(r"^para\s+", "", r, flags=re.I), "x")
            m = re.match(r"se ((?:\w|-)+?[aeiô]r)\b(.*)", pt)
            pt = f"{m[1]}-se{m[2]}" if m else pt
            n = nota(re.sub(r"-se\b", "", pt))
            if not re.match(r"(não )?\w*([aeiô]r|por)\b", pt):      # "gosta de peixe": não virou verbo
                n = min(n, 1)
        else:
            r = tr.get(pedido(t, x), "")
            if ";" in r and len(x.split()) <= 7:
                r = r.split(";")[-1]
            opcoes = [limpar(y, x) for y in (juntos.get(x, ""), r, outra_tentativa(x, tr)) if y]
            n, pt = max(((-1 if copiada(y, x) and y.lower() not in LEXICO else nota(y)), -i, y) for i, y in enumerate(opcoes))[::2] if opcoes else (0, "")
        if pt:
            pt = " ".join(filter(None, [pre, pt, suf])).replace(";", ",")
            if pt.lower() not in (y.lower() for y, _ in out):
                out.append((pt, 3 if nome else n))
    return out


def verbetes(fontes):
    """OrderedDict[(simplificado, pinyin numerado minúsculo)] -> {trad, p, en} por ordem de frequência."""
    freq = {w: i for i, w in reversed(list(enumerate(json.loads((fontes / "_langle_zh/x/freq.json").read_text(encoding="utf8")))))}
    hsk = {l.split("\t")[1] for l in Path(CONTEUDO, "hsk-oficial.tsv").read_text(encoding="utf8").splitlines() if l and l[0] != "#"}
    guia = set(re.findall(r"^([\u3400-\u9fff])\t", (fontes / "hanzi/x/lib/data/tongyong-guifan-2013.txt").read_text(encoding="utf8"), re.M))
    extras = {l.split("=")[0].split("(")[0].strip() for l in Path(CONTEUDO, "vocabulario/extras.txt").read_text(encoding="utf8").replace("|", "\n").splitlines() if "=" in l}
    out, peso = {}, defaultdict(float)
    for t, s, p, en in ler_fontes(fontes):
        r = freq.get(s, 10 ** 6)
        if s in freq and len(p.split()) == len(s) > 1:       # quanto cada leitura de um caractere aparece nas palavras
            for c, x in zip(s, p.lower().replace("u:", "ü").split()):
                peso[c, x] += 1 / (r + 30)
        fixa = s in hsk or s in extras or (len(s) == 1 and s in guia)
        if not fixa and (r >= LIMITE or (p[0].isupper() and r > 30000)):
            continue
        if not HANZI.search(s) or "xx" in p:
            continue
        v = out.setdefault((s, p.lower().replace("u:", "ü")), {"t": [], "p": p, "en": [], "nome": [], "r": r})
        alvo = v["nome"] if p[0].isupper() else v["en"]
        if p[0].islower():
            v["p"] = p
        if t != s and t not in v["t"]:
            v["t"].append(t)
        alvo += [g for g in en if g not in alvo]
    for k, v in out.items():
        v["en"] += v.pop("nome")
        v["peso"] = peso[k]
    return out


if __name__ == "__main__" and "--listar" in sys.argv:
    # com um arquivo de traduções no fim, lista só as palavras que voltaram em inglês, com outras frases de apoio
    pedidos = OrderedDict()
    vs = verbetes(Path(sys.argv[1]))
    feitas = json.loads(Path(sys.argv[4]).read_text(encoding="utf8")) if len(sys.argv) > 4 else None
    for v in vs.values():
        s, _ = analisar(v["en"])
        if feitas is not None:
            for x in [x for _, t, x, _ in s if t == "n" and len(x.split()) <= 3]:
                if any(copiada(y, x) for y, _ in traduzir([("", "n", x, "")], feitas)):
                    pedidos.update({m.format(x): 1 for m in OUTRAS})
            continue
        g = grupo(s)
        if g:
            pedidos[g] = 1
        for _, t, x, _ in s:
            if t != "pronto":
                pedidos[pedido(t, x)] = 1
    json.dump(list(pedidos), open(sys.argv[3], "w", encoding="utf8"), ensure_ascii=False)
    print(len(vs), "verbetes,", len(pedidos), "textos para traduzir")


def ler_mao(vs):
    """Palavras com significado escrito à mão: unidades do app (hsk.json e data.js) e textos (extras.json)."""
    nivel = {}
    for l in Path(CONTEUDO, "hsk-oficial.tsv").read_text(encoding="utf8").splitlines():
        if l and l[0] != "#":
            n, h, *_ = l.split("\t")
            nivel.setdefault(h, n)
    out = OrderedDict()

    def por(h, p, t, n, c):
        k = (h, p.lower())
        if k in out:
            antigos = [x.strip() for x in out[k]["t"].split(";")]
            out[k]["t"] = "; ".join(antigos + [x.strip() for x in t.split(";") if x.strip() not in antigos])
            out[k]["c"] = "/".join(OrderedDict.fromkeys(filter(None, (out[k]["c"] + "/" + c).split("/"))))
        else:
            out[k] = {"p": p, "t": t, "n": str(n or ""), "c": c}

    for u in json.loads((SAIDA / "hsk.json").read_text(encoding="utf8"))["u"]:
        for h, p, t, n, c in u["w"]:
            por(h, p, t, n, c)
    js = (SAIDA.parent.parent / "src" / "data.js").read_text(encoding="utf8")
    for h, p, t in re.findall(r'W\("([^"]+)","([^"]+)","([^"]+)"\)', js):
        por(h, p, {"1": "um", "2": "dois"}.get(t, t) if t.isdigit() else t.replace(" / ", "; "), nivel.get(h), "")
    for h, p, t in json.loads((SAIDA / "extras.json").read_text(encoding="utf8")):
        if (h, p.lower()) not in out:
            por(h, p, t, nivel.get(h), "")
    return out


PRIMEIRAS = set()    # (palavra, pinyin sem espaços): leitura que aparece antes das outras


def ler_manual():
    """dicionario.txt: {(palavra, pinyin sem espaços ou None): significado}. Linha com "!": leituras que vêm primeiro."""
    out = OrderedDict()
    for l in Path(CONTEUDO, "dicionario.txt").read_text(encoding="utf8").splitlines():
        if l[:1] == "!":
            PRIMEIRAS.update(tuple(x.split()) for x in l[1:].split("|"))
        elif l and l[0] != "#":
            for item in l.split("|"):
                esq, pt = item.split("=", 1)
                h, *p = esq.split()
                k = (h, p[0].lower() if p else None)
                if k in out:
                    print("repetida em dicionario.txt:", *k)
                out[k] = pt.strip()
    return out


def ler_pares(nome):
    """dicionario-revisado.txt e dicionario-maquina.txt: {(palavra, pinyin sem espaços): significado}."""
    out = {}
    for l in Path(CONTEUDO, nome).read_text(encoding="utf8").splitlines():
        if l and l[0] != "#":
            esq, pt = l.split("=", 1)
            k = tuple(esq.rsplit(" ", 1))
            if k in out:
                print("repetida em", nome + ":", *k)
            out[k] = pt.strip()
    return out


NUMEROS = {"一": "um", "二": "dois", "三": "três", "四": "quatro", "五": "cinco", "六": "seis", "七": "sete", "八": "oito", "九": "nove", "十": "dez"}


# 一 que conta ou põe em ordem (第一, 一月, 一级) continua yī; 统一 e 唯一 são palavras que terminam em 一.
ORDINAIS = set("一声 一级 一号 一类 一战 一月 一月份 一二 一等 一等奖 一品 一维 一审 一作 一秘 一等一 一对一 一楼 一线 一流 一党 一一对应 一一映射".split())


def falado(h, p):
    """Pinyin como se fala: 一 e 不 mudam conforme a sílaba seguinte (yí cì, bú shì) e o 儿 cola na sílaba anterior (wánr)."""
    from comum import tom
    ps = p.split()
    if len(ps) == len(h):
        for i in range(len(h) - 1):
            a, t = h[i - 1] if i else "", tom(ps[i + 1])
            if h[i] == "不" and ps[i] == "bù":
                ps[i] = "bu" if a == h[i + 1] else "bú" if t == 4 else "bù"
            elif h[i] == "一" and ps[i] == "yī" and h not in ORDINAIS and a not in set("第周期拜十百统唯") and h[i + 1] not in "一二三四五六七八九十〇零月号楼":
                ps[i] = "yi" if len(h) == 3 and a == h[2] else "yí" if t == 4 or h[i + 1] == "个" else "yì" if t else "yī"
    return re.sub(r" r(?= |$)", "r", " ".join(ps))


def tirar_cl(t):
    return re.sub(r"[\t\n\r]+", " ", t).strip(" ;")


def montar():
    fontes, tr = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding="utf8"))
    vs = verbetes(fontes)
    mao = ler_mao(vs)
    por_h = defaultdict(list)
    for (h, num), v in vs.items():
        v["h"], v["num"] = h, num
        v["pin"] = falado(h, " ".join(marcar(x) for x in v["p"].split()))
        por_h[h].append(v)
    linhas, sem_par = [], []
    letras = lambda p: re.sub(r"[^a-z]", "", sem_tom(p).replace("ü", "u"))
    tons = lambda num: "".join(x[-1] if x[-1] in "1234" else "0" for x in num.split())
    from comum import tom
    for (h, pl), m in mao.items():
        cands = [v for v in por_h.get(h, []) if letras(v["pin"]) == letras(pl)]
        def perto(v):
            a, b = pl.split(), v["pin"].lower().split()
            return -sum(tom(x) != tom(y) for x, y in zip(a, b)) * 2 - (0 if v["p"][0].islower() else 1)
        v = max((c for c in cands if "mao" not in c), key=perto, default=None)
        if v is None:
            v = {"h": h, "t": [], "en": [], "r": min([x["r"] for x in por_h.get(h, [])] or [20000])}
            por_h[h].append(v)
            if not cands:
                sem_par.append(h)
        v["mao"] = m
        v["app"] = True
        v["pin"] = m["p"]
    junto = lambda v: re.sub(r"[ '’]", "", v["pin"]).lower()
    faltando = []
    for (h, p), pt in ler_manual().items():
        cands = [v for v in por_h.get(h, []) if p is None or junto(v) == p]
        if not cands and p:       # tom neutro e maiúsculas variam de uma fonte para outra
            cands = [v for v in por_h.get(h, []) if letras(v["pin"]) == letras(p) and len(por_h[h]) == 1]
        if p and "·" in p:
            v = {"h": h, "t": [], "en": [], "r": 15000, "pin": p.replace("·", " ")}
            por_h[h].append(v)
            cands = [v]
        if not cands or (p is None and len(cands) > 1):
            faltando.append(h + (" " + p if p else "") + ("" if not por_h.get(h) else " (" + ", ".join(v["pin"] for v in por_h[h]) + ")"))
        for v in cands:
            v.setdefault("mao", {"t": pt, "n": "", "c": ""})
    if faltando:
        print(len(faltando), "de dicionario.txt sem par:", " | ".join(faltando))
    revisado, maquina = ler_pares("dicionario-revisado.txt"), ler_pares("dicionario-maquina.txt")
    for k in revisado.keys() & maquina.keys():
        print("nos dois arquivos:", *k)
    sobra = revisado.keys() | maquina.keys()
    total = auto = vazios = fracos = 0
    usados, duvidas = [], []
    aprender_lexico(sys.argv[3])
    for h, lista in por_h.items():
        for v in lista:
            sentidos, cl = analisar(v["en"])
            k = (h, junto(v))
            if "mao" not in v and (k in revisado or k in maquina):
                n, c, marca = "", "", "" if k in revisado else "~"
                pt = revisado.get(k) or maquina[k]
                auto += bool(marca)
                sobra.discard(k)
            elif "mao" in v:
                m = v["mao"]
                pt = NUMEROS[h] if h in NUMEROS and m["t"].isdigit() else m["t"]
                n, c, marca = m["n"], m["c"], ""
            else:
                lp = [x for x in traduzir(sentidos, tr, v["pin"][0].isupper()) if not re.fullmatch(rf"(?:variante de|ver|usado em|o mesmo que) {re.escape(h)}", x[0])]
                if not lp:
                    vazios += 1
                    continue
                bons = [x for x, n in lp if n >= 2]
                fracos += not bons
                if not bons:
                    duvidas.append((v["r"], h, v["pin"], "; ".join(x for x, _ in lp), "; ".join(v["en"])))
                lp = bons
                pt, n, c = "; ".join(lp), "", ""
                # "~" = traduzido automaticamente; sem nenhum significado confiável, o app mostra só o inglês
                marca = "~" if not lp or any(t != "pronto" for _, t, _, _ in sentidos) else ""
                auto += bool(marca)
            en = [re.sub(rf"{REF}", lambda r: simples(r[0]), g) for g in v["en"] if not re.match(r"CL:|Taiwan pr\.|also pr\.|Japanese variant", g)]
            en_txt, tam = [], 0
            for g in en:
                if tam + len(g) > 220 and en_txt:
                    break
                en_txt.append(g)
                tam += len(g)
            num_tons = "".join(str(tom(x)) for x in v["pin"].split())
            campos = [h, "/".join(v["t"]), v["pin"], letras(v["pin"]) + num_tons, n, c, marca + tirar_cl(pt), tirar_cl("; ".join(en_txt)), ",".join(x for x in cl if x != h)]
            # leituras da mesma palavra: primeiro a que o app ensina, depois a mais usada
            linhas.append((v["r"], h, 0 if (h, junto(v)) in PRIMEIRAS else 1, int(n or 9), 0 if v.get("app") else 1, 0 if v["pin"][:1].islower() else 1, -v.get("peso", 0), "\t".join(campos).rstrip("\t")))
            usados.append(h)
            total += 1
    if sobra:
        print(len(sobra), "dos arquivos revisado/maquina sem par:", " | ".join(" ".join(k) for k in sorted(sobra)[:40]))
    linhas.sort()
    gravar("dic.txt", "\n" + "\n".join(l[-1] for l in linhas) + "\n")
    if len(sys.argv) > 4:
        Path(sys.argv[4]).write_text("\n".join("\t".join(map(str, d)) for d in sorted(duvidas)), encoding="utf8")
    print(total, "verbetes |", auto, "com tradução automática |", fracos, "só em inglês |", vazios, "sem significado |", len(sem_par), "do app fora do CC-CEDICT:", " ".join(sem_par[:60]))
    caracteres(fontes, usados)


def caracteres(fontes, palavras):
    """caracteres.txt: caractere, radical (1–214), traços fora do radical, total de traços, componentes."""
    uso = defaultdict(int)
    for h in palavras:
        for c in h:
            if HANZI.match(c):
                uso[c] += 1
    import subprocess
    js = f"""import {{ getRadicalStroke, getEquivalentIdeograph, getRadicalCharacter }} from {json.dumps(str((fontes / 'unicode-han-radical-stroke/x/index.mjs').resolve()))};
      const o = {{}}; for (const c of {json.dumps("".join(uso))}) {{ const r = getRadicalStroke(c.codePointAt(0)); if (r) o[c] = [r.radical, r.residualStrokes, r.totalStrokes]; }}
      const rad = []; for (let i = 1; i < 215; i++) rad.push(getEquivalentIdeograph(getRadicalCharacter(i).codePointAt(0)) || getRadicalCharacter(i));
      console.log(JSON.stringify([o, rad]));"""
    r = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True)
    dados, radicais = json.loads(r.stdout)
    partes = {}
    for m in re.finditer(r"^(.):([a-z0-9/]+)\(([^)]*)\)", (fontes / "hanzi/x/lib/data/cjk-decomp.txt.js").read_text(encoding="utf8"), re.M):
        ps = [x for x in m[3].split(",") if len(x) == 1 and not x.isdigit()]
        if m[2][0] in "adswrgb" or m[2].startswith(("st", "ra")):
            if len(ps) == len(m[3].split(",")) and len(ps) >= 2 and m[1] not in ps:
                partes[m[1]] = "".join(ps)
    # O Unihan conta os traços de algumas peças à moda antiga (辶 com 4, 艹 com 4): vale o que se escreve hoje na China.
    for f in (SAIDA.parent / "hanzi/t").glob("*.json"):
        for c, d in json.loads(f.read_text(encoding="utf8")).items():
            if c in dados:
                dados[c][2] = min(dados[c][2], len(d["s"]))
    out = [f"{c}\t{dados[c][0]}\t{max(0, dados[c][1])}\t{dados[c][2]}\t{partes.get(c, '')}".rstrip("\t") for c in sorted(dados, key=lambda c: (dados[c][0], dados[c][1], -uso[c]))]
    gravar("caracteres.txt", "\n" + "\n".join(out) + "\n")
    print(len(out), "caracteres,", len(partes), "decomposições; radicais:", "".join(radicais))


if __name__ == "__main__" and "--listar" not in sys.argv:
    montar()

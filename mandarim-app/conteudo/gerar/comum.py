"""Funções usadas por todos os geradores de conteúdo do Mandarim (só biblioteca padrão)."""
import json, re, unicodedata
from functools import lru_cache
from pathlib import Path

CONTEUDO = Path(__file__).resolve().parent.parent
APP = CONTEUDO.parent / "frontend"
SAIDA = APP / "public" / "data"

HANZI = re.compile(r"[\u3400-\u9fff]")
MARCAS = {"\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4}
VOGAIS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}


def sem_tom(s):
    """'Lǜ’ér' -> 'lü’er' (sem marca de tom, minúsculas, com ü)."""
    d = unicodedata.normalize("NFD", s.lower())
    return unicodedata.normalize("NFC", "".join(c for c in d if c not in MARCAS))


def tom(silaba):
    """Número do tom (1 a 4) ou 0 quando é neutro."""
    return next((MARCAS[c] for c in unicodedata.normalize("NFD", silaba) if c in MARCAS), 0)


def marcar(numerado):
    """Pinyin com número -> com acento: 'lu:4' -> 'lǜ', 'r5' -> 'r'."""
    m = re.fullmatch(r"([A-Za-zü:]+)([1-5])", numerado.replace("v", "ü"))
    if not m:
        return numerado
    s, t = m[1].replace("u:", "ü").replace("U:", "Ü"), int(m[2])
    if t == 5:
        return s
    b = s.lower()
    i = next((b.index(v) for v in ("a", "e") if v in b), -1)
    if i < 0:
        i = b.index("ou") if "ou" in b else max((b.rfind(v) for v in "iouü"), default=-1)
    if i < 0:
        return s
    c = VOGAIS[b[i]][t - 1]
    return s[:i] + (c.upper() if s[i].isupper() else c) + s[i + 1:]


def ler_fontes(pasta):
    """Dicionário CC-CEDICT (pacote npm cedict-json) -> lista de (trad, simp, pinyin numerado, [inglês])."""
    d = json.loads(Path(pasta, "cedict-json/x/cedict.json").read_text(encoding="utf8"))
    return [(e["traditional"], e["simplified"], e["pinyin"], e["english"]) for e in d]


class Silabas:
    """Separa o pinyin oficial ('bāngmáng') em sílabas alinhadas aos caracteres ('bāng máng')."""

    def __init__(self, cedict):
        self.leituras, self.validas = {}, set()
        for _, s, p, _ in cedict:
            ps = p.split()
            if len(ps) != len(s):
                continue
            for c, x in zip(s, ps):
                if HANZI.match(c):
                    b = re.sub(r"[1-5]$", "", x).lower().replace("u:", "ü")
                    self.leituras.setdefault(c, set()).add(b)
                    self.validas.add(b)
        self.validas -= {"r", "xx", "m", "n", "ng", "hm", "hng"}

    def separar(self, h, p):
        p = unicodedata.normalize("NFC", p.split("/")[0])
        pedacos = [x for x in re.split(r"[\s’'·\-,，]+", p) if x]
        chars = [c for c in h if HANZI.match(c)]

        @lru_cache(None)
        def melhor(i, k, j):  # caractere i, pedaço k, posição j -> (pontos, sílabas)
            if k == len(pedacos):
                return (0, ()) if i == len(chars) else None
            if j == len(pedacos[k]):
                return melhor(i, k + 1, 0)
            if i == len(chars):
                return None
            opcoes = []
            base = pedacos[k]
            for fim in range(j + 1, min(len(base), j + 7) + 1):
                s = base[j:fim]
                b = sem_tom(s)
                if b in self.validas:
                    r = melhor(i + 1, k, fim)
                    if r:
                        opcoes.append((r[0] + (2 if b in self.leituras.get(chars[i], ()) else 0), (s,) + r[1]))
                # érhuà: 玩儿 wánr — o 儿 não tem sílaba própria
                if b.endswith("r") and b[:-1] in self.validas and i + 1 < len(chars) and chars[i + 1] == "儿":
                    r = melhor(i + 2, k, fim)
                    if r:
                        opcoes.append((r[0] + 3, (s,) + r[1]))
            return max(opcoes, default=None)

        r = melhor(0, 0, 0)
        return " ".join(r[1]) if r else None


def alinhar(h, p):
    """[(caractere, sílaba)], com '' no 儿 que só enrola a sílaba anterior. None se não casar."""
    sil, out, k = p.split(), [], 0
    for c in h:
        if not HANZI.match(c):
            out.append((c, ""))
        elif c == "儿" and k and sem_tom(sil[k - 1]).endswith("r") and sem_tom(sil[k - 1]) != "er" and not (k < len(sil) and sem_tom(sil[k]) == "er"):
            out.append((c, ""))
        elif k < len(sil):
            out.append((c, sil[k]))
            k += 1
        else:
            return None
    return out if k == len(sil) else None


def gravar(nome, dados):
    SAIDA.mkdir(parents=True, exist_ok=True)
    texto = dados if isinstance(dados, str) else json.dumps(dados, ensure_ascii=False, separators=(",", ":"))
    (SAIDA / nome).write_text(texto, encoding="utf8")
    print(f"{nome}: {len(texto.encode('utf8')) / 1e6:.2f} MB")

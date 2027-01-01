"""Lê os textos chineses do conteúdo (palavras separadas por espaço) e coloca o pinyin em cada palavra.

Formato: '我 是 巴西人 。'  — para forçar uma leitura: '还{huán}'. Saída: ('我|是|巴西人|。', 'wǒ|shì|bā xī rén|').
"""
import re
from collections import OrderedDict

from comum import HANZI, Silabas, alinhar, marcar, sem_tom, tom

# Leitura mais comum de caracteres soltos com mais de uma (as exceções são marcadas no texto com {}).
PADRAO = {"的": "de", "了": "le", "着": "zhe", "得": "de", "地": "de", "还": "hái", "都": "dōu", "好": "hǎo", "长": "cháng", "为": "wèi", "行": "xíng", "会": "huì", "要": "yào",
          "种": "zhǒng", "只": "zhǐ", "中": "zhōng", "教": "jiāo", "累": "lèi", "大": "dà", "和": "hé", "吧": "ba", "呢": "ne", "吗": "ma", "啊": "a", "呀": "ya", "哪": "nǎ", "那": "nà",
          "这": "zhè", "个": "gè", "过": "guò", "上": "shàng", "下": "xià", "来": "lái", "去": "qù", "说": "shuō", "看": "kàn", "干": "gàn", "发": "fā", "倒": "dào", "分": "fēn",
          "几": "jǐ", "间": "jiān", "将": "jiāng", "觉": "jué", "空": "kōng", "量": "liáng", "没": "méi", "难": "nán", "便": "biàn", "亲": "qīn", "色": "sè", "少": "shǎo", "数": "shǔ",
          "弹": "tán", "调": "tiáo", "相": "xiāng", "应": "yīng", "与": "yǔ", "正": "zhèng", "重": "zhòng", "转": "zhuǎn", "作": "zuò", "朝": "cháo", "当": "dāng", "谁": "shéi", "什么": "shén me",
          "两": "liǎng", "尽": "jìn", "被": "bèi", "给": "gěi", "更": "gèng", "系": "xì", "传": "chuán", "落": "luò", "血": "xiě", "似": "sì", "嗯": "ǹg", "喂": "wèi", "哦": "ò", "挺": "tǐng",
          "背": "bèi", "假": "jiǎ", "盛": "shèng", "曲": "qǔ", "散": "sàn", "扇": "shàn", "切": "qiē", "待": "dāi", "铺": "pù", "钉": "dìng", "冲": "chōng", "担": "dān", "压": "yā", "藏": "cáng",
          "一": "yī", "不": "bù", "乐": "lè", "叶": "yè", "雪地": "xuě dì", "换上": "huàn shàng", "点上": "diǎn shàng", "补上": "bǔ shàng", "一场": "yī cháng", "好好儿": "hǎo hāor", "大雪": "dà xuě", "岂": "qǐ", "地方": "dì fang", "之": "zhī", "而": "ér", "把": "bǎ", "像": "xiàng", "对": "duì", "向": "xiàng", "从": "cóng", "跟": "gēn", "里": "lǐ", "家": "jiā", "子": "zi", "儿": "ér",
          "静静": "jìng jìng", "薄薄": "báo báo", "家家": "jiā jiā", "短短": "duǎn duǎn", "排排": "pái pái", "下不了手": "xià bu liǎo shǒu", "带不走": "dài bu zǒu"}
ANTES_DE_CLASSIFICADOR = re.compile(r"^[这那哪每几两半]$|[一二三四五六七八九十百千万]$")      # 一只猫 yì zhī māo, mas 我只有 wǒ zhǐ yǒu
PONTOS = "，。？！、：；…—“”‘’《》（）·"


class Leitor:
    def __init__(self, cedict, oficial, mao, nomes=()):
        self.sil = Silabas(cedict)
        self.nomes = {h for h, _ in nomes}
        self.lex = {}          # palavra -> leituras, da fonte mais confiável para a menos
        self.fonte = {}
        for h, p, _ in mao:
            self._por(h, p, "curso")
        for e in oficial:
            self._por(e["h"], self.sil.separar(e["h"], e["p"]) or e["p"].split("/")[0], "hsk")
        for h, p in nomes:
            self.lex[h], self.fonte[h] = [p], "nome"
        for _, s, p, _ in cedict:
            if self.fonte.get(s) in (None, "cedict") and len(p.split()) == len(s):
                q = " ".join(marcar(x) for x in p.split())
                # nomes próprios e sobrenomes ficam por último
                self._por(s, q.lower() if q[:1].islower() or re.search(r"^(星期|周|礼拜).|月$", s) else q, "cedict")
        self.avisos = OrderedDict()

    def _por(self, h, p, fonte):
        p = re.sub(r" r(?= |$)", "r", re.sub(r"[.,?!]", "", p))      # 玩儿 wánr
        if h not in self.lex or (self.fonte[h] == "curso" and fonte == "hsk"):
            self.lex[h], self.fonte[h] = [p], fonte
        elif p not in self.lex[h]:
            self.lex[h].append(p)

    def leitura(self, h):
        if h in PADRAO:
            return PADRAO[h]
        ls = self.lex.get(h)
        if ls:
            comuns = [x for x in ls if x[:1].islower()] or ls
            if len(comuns) > 1:
                self.avisos.setdefault(h, comuns)
            return comuns[0]
        # palavra montada: divide nos maiores pedaços conhecidos (第一天, 看不见)
        melhor = None
        if len(h) > 1 and h[-1] in "上里" and h[:-1] in self.lex and h[:-1] not in "得不":
            return self.leitura(h[:-1]) + (" shang" if h[-1] == "上" else " lǐ")
        if len(h) == 2 and h[0] == h[1]:  # verbo repetido: 想想 xiǎng xiang
            return self.leitura(h[0]) + " " + sem_tom(self.leitura(h[0]))
        for i in range(len(h) - 1, 0, -1):
            if h[:i] in self.lex or h[:i] in PADRAO:
                melhor = self.leitura(h[:i]) + " " + self.leitura(h[i:])
                break
        if melhor is None:
            self.avisos[h] = ["SEM LEITURA"]
            return "?"
        self.avisos.setdefault(h, ["montada: " + melhor])
        return melhor

    def ler(self, texto):
        """Devolve (palavras, pinyins) como listas paralelas."""
        ks, ps = [], []
        for item in re.findall(r"[^\s{}]+\{[^}]*\}|\S+", texto):
            m = re.fullmatch(r"([^{}]+)\{([^}]+)\}", item)
            pedacos = [(m[1], m[2])] if m else [(x, None) for x in re.findall(rf"[{PONTOS}]|[^{PONTOS}]+", item)]
            for h, p in pedacos:
                ks.append(h)
                if not HANZI.search(h):
                    ps.append("")
                else:
                    ps.append(p or ("zhī" if h == "只" and ks[:-1] and ANTES_DE_CLASSIFICADOR.search(ks[-2]) else self.leitura(h)))
        self._sandhi(ks, ps)
        for h, p in zip(ks, ps):
            if p and HANZI.fullmatch(h[:1]) and all(HANZI.match(c) for c in h):
                assert alinhar(h, p), (h, p, texto)
        return ks, ps

    @staticmethod
    def _sandhi(ks, ps):
        """Muda o tom de 一 e 不 conforme a sílaba seguinte, como nos livros do HSK."""
        chars = [(i, j) for i, p in enumerate(ps) if p for j in range(len(p.split()))]
        sil = [p.split() for p in ps]
        for x, (i, j) in enumerate(chars):
            c = ks[i][j] if len(sil[i]) == len(ks[i]) else ""
            if c not in "一不" or c == "":
                continue
            prox = chars[x + 1] if x + 1 < len(chars) else None
            # não atravessa pontuação
            if prox and prox[0] != i and any(not ps[k] for k in range(i + 1, prox[0])):
                prox = None
            t = tom(sil[prox[0]][prox[1]]) if prox else None
            ant = ks[i][j - 1] if j else (ks[i - 1] if i else "")
            if c == "不" and (j == 0 or ks[i] in ("从不", "决不", "绝不", "毫不", "并不", "永不", "再不")):
                sil[i][j] = "bú" if t == 4 else "bù"
            elif c == "一" and j == 0:
                seguinte = ks[prox[0]][prox[1]:prox[1] + 1] if prox else ""
                numero = ant.endswith(("第", "十", "百", "零", "〇", "周", "星期")) or seguinte in tuple("月号日楼") or (prox and prox[0] == i and seguinte in "一二三四五六七八九十")
                if not numero and prox:
                    sil[i][j] = "yí" if t in (4, 0) and (t == 4 or seguinte == "个") else "yì"
        for i, s in enumerate(sil):
            if ps[i]:
                ps[i] = " ".join(s)

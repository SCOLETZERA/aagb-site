"""Ajustes de português europeu para o do Brasil nas traduções automáticas."""
import re

TROCAS = {
    "uma camisola": "um suéter", "a camisola": "o suéter", "da camisola": "do suéter", "esta camisola": "este suéter", "uma equipa": "uma equipe",
    "património": "patrimônio", "insecto": "inseto", "insectos": "insetos", "objecções": "objeções", "acta": "ata", "veredicto": "veredito",
    "objectivo": "objetivo", "objectivos": "objetivos", "projecto": "projeto", "projectos": "projetos", "actividade": "atividade", "actividades": "atividades",
    "actual": "atual", "actuais": "atuais", "actualmente": "atualmente", "acção": "ação", "acções": "ações", "direcção": "direção", "direcções": "direções",
    "director": "diretor", "directora": "diretora", "directamente": "diretamente", "directo": "direto", "directa": "direta", "correcto": "correto", "correcta": "correta",
    "exacto": "exato", "exacta": "exata", "exactamente": "exatamente", "efectivamente": "efetivamente", "efeito": "efeito", "colecção": "coleção", "selecção": "seleção",
    "protecção": "proteção", "óptimo": "ótimo", "óptima": "ótima", "baptismo": "batismo", "facto": "fato", "factos": "fatos", "contacto": "contato", "contactos": "contatos",
    "contactar": "contatar", "equipa": "equipe", "equipas": "equipes", "autocarro": "ônibus", "autocarros": "ônibus", "comboio": "trem", "comboios": "trens",
    "telemóvel": "celular", "telemóveis": "celulares", "ecrã": "tela", "ecrãs": "telas", "frigorífico": "geladeira", "camisola": "suéter", "camisolas": "suéteres",
    "registo": "registro", "registos": "registros", "planear": "planejar", "planeia": "planeja", "planeiam": "planejam", "planeou": "planejou", "planeamento": "planejamento",
    "controlo": "controle", "utilizador": "usuário", "utilizadores": "usuários", "ficheiro": "arquivo", "ficheiros": "arquivos", "económico": "econômico", "económica": "econômica",
    "económicos": "econômicos", "económicas": "econômicas", "académico": "acadêmico", "académica": "acadêmica", "fenómeno": "fenômeno", "fenómenos": "fenômenos",
    "António": "Antônio", "género": "gênero", "géneros": "gêneros", "bebé": "bebê", "bebés": "bebês", "electrónico": "eletrônico", "eletrónico": "eletrônico",
    "eletrónica": "eletrônica", "eletrónicos": "eletrônicos", "prémio": "prêmio", "prémios": "prêmios", "ténis": "tênis", "cómodo": "confortável", "quilómetro": "quilômetro",
    "quilómetros": "quilômetros", "metro": "metrô", "passadeira": "faixa de pedestres", "rapariga": "garota", "raparigas": "garotas", "relva": "grama", "sumo": "suco", "sumos": "sucos",
    "gelado": "sorvete", "gelados": "sorvetes", "reformado": "aposentado", "reformada": "aposentada", "constipação": "resfriado", "secretária": "escrivaninha", "húmido": "úmido", "húmida": "úmida",
    "connosco": "conosco", "dezasseis": "dezesseis", "dezassete": "dezessete", "dezanove": "dezenove", "catorze": "quatorze", "desporto": "esporte", "desportos": "esportes",
    "desportivo": "esportivo", "desportiva": "esportiva", "peão": "pedestre", "peões": "pedestres", "fato de banho": "maiô", "polícias": "policiais", "aterrar": "pousar", "aterrou": "pousou",
    "portagem": "pedágio", "carta de condução": "carteira de motorista", "casa de banho": "banheiro", "pequeno-almoço": "café da manhã", "pequeno almoço": "café da manhã",
    "sandes": "sanduíche", "guarda-redes": "goleiro", "golo": "gol", "golos": "gols", "adepto": "torcedor", "adeptos": "torcedores", "banda desenhada": "quadrinhos",
    "paragem de ônibus": "ponto de ônibus", "paragem": "parada", "montra": "vitrine", "talho": "açougue", "empregado de mesa": "garçom", "propina": "mensalidade", "propinas": "mensalidades",
    "código postal": "CEP", "workaholic": "viciado em trabalho", "morada": "endereço", "perceber": "entender", "perceberam": "entenderam", "percebeu": "entendeu", "percebo": "entendo",
    "autoestrada": "rodovia", "autoestradas": "rodovias", "boleia": "carona", "assento de carro": "banco do carro", "câmara municipal": "prefeitura", "1o de janeiro": "1º de janeiro",
}
# formas de "tu" mais comuns -> "você"
TU = {"vais": "vai", "tens": "tem", "estás": "está", "és": "é", "queres": "quer", "podes": "pode", "sabes": "sabe", "fazes": "faz", "vens": "vem", "dizes": "diz", "gostas": "gosta",
      "achas": "acha", "precisas": "precisa", "deves": "deve", "foste": "foi", "estavas": "estava", "fizeste": "fez", "tiveste": "teve", "disseste": "disse", "viste": "viu", "comes": "come",
      "contigo": "com você", "teu": "seu", "tua": "sua", "teus": "seus", "tuas": "suas", "vires": "vier", "fores": "for", "tiveres": "tiver", "quiseres": "quiser", "puderes": "puder",
      "consegues": "consegue", "conheces": "conhece", "trabalhas": "trabalha", "moras": "mora", "falas": "fala", "ficas": "fica", "pensas": "pensa", "esqueças": "esqueça", "tu": "você",
      "comeste": "comeu", "ouviste": "ouviu", "chegaste": "chegou", "deixaste": "deixou", "andas": "anda", "lembras": "lembra", "olhas": "olha", "pareces": "parece", "sejas": "seja", "digas": "diga",
      "faças": "faça", "vás": "vá", "tenhas": "tenha", "estejas": "esteja", "preocupes": "preocupe", "dormiste": "dormiu", "compraste": "comprou", "recebeste": "recebeu", "esqueceste": "esqueceu"}
PRON = r"(me|te|se|lhe|lhes|nos|o|a|os|as|lo|la|los|las|no|na)"
INF = {"ar": "ando", "er": "endo", "ir": "indo", "or": "ondo"}


def _juntar(mapa):
    """Um único padrão com todas as trocas, das expressões mais longas para as mais curtas."""
    return re.compile(r"(?<![\w-])(?:" + "|".join(re.escape(a) for a in sorted(mapa, key=len, reverse=True)) + r")(?![\w-])", re.I)


TROCAS_MIN = {a.lower(): b for a, b in TROCAS.items()}
_TROCAS, _TU = _juntar(TROCAS), _juntar(TU)


def _igual(m, novo):
    return novo[:1].upper() + novo[1:] if m[0][:1].isupper() else novo


def brasil(t):
    """Devolve a tradução com vocabulário e colocação de pronomes do Brasil."""
    t = re.sub(r"^[-–—]\s+", "", t.replace("’", "'").strip())
    t = _TROCAS.sub(lambda m: _igual(m, TROCAS_MIN[m[0].lower()]), t)
    t = _TU.sub(lambda m: _igual(m, TU[m[0].lower()]), t)
    t = re.sub(r"(\w)ámos\b", r"\1amos", t)
    # estou a fazer -> estou fazendo
    t = re.sub(r"\b(est(?:ou|á|amos|ão|ava|avam|ávamos|eve|iveram)|continu(?:a|am|ou|aram)|and(?:a|am|ava)) a (\w+)(ar|er|ir)\b", lambda m: f"{m[1]} {m[2]}{INF[m[3]]}", t, flags=re.I)
    # Ele deve-me -> Ele me deve (só quando há algo antes do verbo na frase)
    def proclise(m):
        antes, verbo, p = m[1], m[2], m[3]
        if p in ("lo", "la", "los", "las", "no", "na") or re.search(r"(ar|er|ir|ô|ê|á|í)$", verbo):
            return m[0]
        return f"{antes} {p} {verbo}"
    t = re.sub(rf"(\b[\wÀ-ú]+) ([\wÀ-ú]+)-(me|te|se|lhe|lhes|nos|o|a|os|as)\b(?!-)", proclise, t)
    return t


# sinais de tradução ruim ou ainda europeia: a frase não vai para os exercícios
SUSPEITO = re.compile(r"\b(vós|vosso|vossa|ides|sois|hei de|haveis|-nos-|ecrã|ninguém não)\b|\bERRO\b|[a-zà-ú]-(lo|la|los|las)-", re.I)

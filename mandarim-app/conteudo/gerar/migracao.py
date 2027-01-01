"""Lista das palavras das unidades da versão 1.5, para converter o progresso de quem atualiza o app.

Uso: git show 5067e3e:mandarim-app/frontend/public/data/hsk.json | python3 -I gerar/migracao.py
"""
import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comum import gravar
from vocabulario import ler_mao

ja, por_nivel = {h for h, _, _ in ler_mao()}, {}
for w in json.load(sys.stdin):
    if w["h"] not in ja:
        ja.add(w["h"])
        por_nivel.setdefault(w["n"], []).append(w["h"])
saida = {f"n{n}": " ".join(ws) for n, ws in por_nivel.items() if n < 7}
ws = por_nivel[7]
t = -(-len(ws) // 3)
saida.update({f"n7{x}": " ".join(ws[i * t:(i + 1) * t]) for i, x in enumerate("abc")})
gravar("migracao.json", saida)
print({k: len(v.split()) for k, v in saida.items()})

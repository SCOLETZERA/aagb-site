// Busca por desenho: desenha os caracteres mais comuns com tremor, tamanho e traços ligados, e vê se o certo aparece.
import { readFileSync } from "node:fs";
import { carregarApp, confere, fim, json, publico } from "./apoio.mjs";

const { lerFormas, reconhecer } = await carregarApp({ "reconhecer.js": ["lerFormas", "reconhecer"] });
const buf = readFileSync(publico("hanzi/formas.bin"));
const base = lerFormas(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
confere("caracteres conhecidos: " + base.formas.length, base.formas.length > 9000);
let semente = 7; const acaso = () => ((semente = (semente * 16807) % 2147483647) / 2147483647) - 0.5;
const arq = {}, medianas = (c) => (arq[c.codePointAt(0) % 128] ||= json(`hanzi/t/${c.codePointAt(0) % 128}.json`))[c]?.m;
const chars = base.formas.slice(0, 1200).map((f) => f.c).filter((c, i) => i % 6 === 0 && medianas(c));
function rodar(nome, mexer, minimo1, minimo5) {
  let um = 0, cinco = 0, ms = 0;
  for (const c of chars) {
    const t = mexer(medianas(c).map((m) => m.map(([x, y]) => [x / 4, (900 - y) / 4])));
    const t0 = performance.now(), r = reconhecer(base, t, 12); ms += performance.now() - t0;
    if (r[0] === c) um++; if (r.slice(0, 5).includes(c)) cinco++;
  }
  const a = (um / chars.length) * 100, b = (cinco / chars.length) * 100;
  confere(`${nome}: 1º ${a.toFixed(1)}%, entre os 5 primeiros ${b.toFixed(1)}%, ${(ms / chars.length).toFixed(1)} ms`, a >= minimo1 && b >= minimo5);
}
const tremer = (t, n) => t.map((s) => { const dx = acaso() * n * 1.5, dy = acaso() * n * 1.5; return s.map(([x, y]) => [x + dx + acaso() * n, y + dy + acaso() * n]); });
rodar("limpo", (t) => t, 95, 99);
rodar("tremido", (t) => tremer(t, 14), 85, 96);
rodar("achatado e deslocado", (t) => tremer(t, 8).map((s) => s.map(([x, y]) => [x * 0.5 + 80, y * 0.38 + 20])), 80, 94);
rodar("dois traços ligados", (t) => (t.length < 3 ? t : [[...t[0], ...t[1]], ...t.slice(2)]), 75, 92);
confere("quadro vazio", reconhecer(base, []).length === 0);
confere("um ponto só não quebra", Array.isArray(reconhecer(base, [[[10, 10]]])));
fim();

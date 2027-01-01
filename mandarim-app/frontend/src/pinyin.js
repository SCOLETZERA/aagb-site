// Tons, sílabas e alinhamento entre caracteres e pinyin.
const MARCAS = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
const VOGAIS = { a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" };
export const ehHanzi = (c) => (c >= "\u3400" && c <= "\u9fff");
export const temHanzi = (s) => [...s].some(ehHanzi);

/** Tom de uma sílaba com acento: 1 a 4, ou 0 quando é neutro. */
export function tomDe(silaba) {
  for (const c of silaba.normalize("NFD")) if (MARCAS[c]) return MARCAS[c];
  return 0;
}

/** "Lǜ" -> "lü": minúsculas e sem a marca de tom. */
export const semTom = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/g, "").normalize("NFC");

/** Só letras de a a z, para comparar o que a pessoa digitou: "lǜ chá" -> "lucha". */
export const soLetras = (s) => semTom(s).replace(/ü|v/g, "u").replace(/[^a-z]/g, "");

/** Coloca o acento no lugar certo: marcar("lü", 4) -> "lǜ". */
export function marcar(silaba, tom) {
  if (!tom || tom > 4) return silaba;
  const b = silaba.toLowerCase();
  let i = b.indexOf("a");
  if (i < 0) i = b.indexOf("e");
  if (i < 0) i = b.indexOf("ou");
  if (i < 0) for (let k = b.length - 1; k >= 0 && i < 0; k--) if (VOGAIS[b[k]]) i = k;
  if (i < 0) return silaba;
  const c = VOGAIS[b[i]][tom - 1];
  return silaba.slice(0, i) + (silaba[i] === b[i] ? c : c.toUpperCase()) + silaba.slice(i + 1);
}

/** [[caractere, sílaba]]. No 儿 que só enrola a sílaba anterior (玩儿 wánr) a sílaba é "". Devolve null se não casar. */
export function alinhar(h, p) {
  const sil = p.split(/\s+/).filter(Boolean), out = [];
  let k = 0;
  for (const c of h) {
    if (!ehHanzi(c)) { out.push([c, ""]); continue; }
    const ant = k ? semTom(sil[k - 1]) : "";
    if (c === "儿" && ant.endsWith("r") && ant !== "er" && !(k < sil.length && semTom(sil[k]) === "er")) out.push([c, null]);
    else if (k < sil.length) out.push([c, sil[k++]]);
    else return null;
  }
  if (k !== sil.length) return null;
  return out.map(([c, s], i) => [c, s === null ? "" : s, s === null ? out[i - 1][1] : s]);
}

/** Tom de cada caractere da palavra (0 = neutro, -1 = sem informação). */
export function tons(h, p) {
  const a = p ? alinhar(h, p) : null;
  return a ? a.map(([c, , s]) => (ehHanzi(c) ? tomDe(s) : -1)) : [...h].map(() => -1);
}

/** Aceita pinyin com acento, com número ou sem tom. Devolve { letras: "bangmang", tons: "12" | "", trema }. */
export function lerPinyin(texto) {
  const t = texto.trim().toLowerCase();
  if (!t || /[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü0-5\s'’·-]/.test(t)) return null;
  let tonsLidos = "";
  if (/\d/.test(t)) tonsLidos = t.replace(/[^0-5]/g, "").replace(/5/g, "0");
  else if (tomDe(t)) tonsLidos = t.split(/[\s'’·-]+/).filter(Boolean).map((s) => tomDe(s)).join("");
  return { letras: soLetras(t), tons: tonsLidos, trema: /[üvǖǘǚǜ]/.test(t) };
}

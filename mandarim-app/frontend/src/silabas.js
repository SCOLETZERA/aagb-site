// As partes da sílaba: consoante do começo (inicial), final e tom.
import { semTom, tomDe } from "./pinyin.js";

export const INICIAIS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "0"];
export const GRUPOS = [
  ["Vogais", ["a", "o", "e", "-i", "i", "u", "ü"]],
  ["Ditongos", ["ai", "ei", "ao", "ou", "er"]],
  ["Com n e ng", ["an", "en", "ang", "eng", "ong"]],
  ["Com i", ["ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong"]],
  ["Com u", ["ua", "uo", "uai", "ui", "uan", "un", "uang", "ueng"]],
  ["Com ü", ["üe", "üan", "ün"]],
];
export const FINAIS = GRUPOS.flatMap((g) => g[1]);
const SEM_INICIAL = { i: "yi", ia: "ya", ie: "ye", iao: "yao", iu: "you", ian: "yan", in: "yin", iang: "yang", ing: "ying", iong: "yong", u: "wu", ua: "wa", uo: "wo", uai: "wai", ui: "wei", uan: "wan", un: "wen", uang: "wang", ueng: "weng", ü: "yu", üe: "yue", üan: "yuan", ün: "yun", "-i": "" };
const SECAS = ["zh", "ch", "sh", "r", "z", "c", "s"];

function escrever(ini, fin) {
  if (ini === "0") return SEM_INICIAL[fin] ?? fin;
  if (fin === "-i") return SECAS.includes(ini) ? ini + "i" : "";
  if (SECAS.includes(ini) && /^i/.test(fin)) return "";
  if (["j", "q", "x"].includes(ini)) return /^ü/.test(fin) ? ini + "u" + fin.slice(1) : /^u/.test(fin) ? "" : ini + fin;
  return ini + fin;
}
/** Como se escreve a sílaba, ou "" se ela não existe em mandarim. existe: as sílabas de pinyin.json. */
export const silaba = (ini, fin, existe) => { const s = escrever(ini, fin); return s && existe[s] ? s : ""; };

const PARTES = new Map(INICIAIS.flatMap((i) => FINAIS.map((f) => [escrever(i, f), [i, f]])).filter((x) => x[0]));
/** "shuǐ" -> { ini: "sh", fin: "ui", comeco: "sh", resto: "uǐ", tom: 3, er: false }. er: o r que enrola o fim (wánr). null se não for uma sílaba. */
export function separarSilaba(s) {
  let base = semTom(s), er = false, resto = s;
  if (!PARTES.has(base) && base.endsWith("r")) { base = base.slice(0, -1); resto = s.slice(0, -1); er = true; }
  const x = PARTES.get(base);
  if (!x) return null;
  const n = x[0] === "0" ? 0 : x[0].length;
  return { ini: x[0], fin: x[1], comeco: resto.slice(0, n), resto: resto.slice(n), tom: tomDe(s), er, base };
}
/** Sílabas que um ouvido brasileiro confunde com esta: troca a consoante ou a final por uma vizinha. */
export function parecidas(ini, fin, d) {
  const s = silaba(ini, fin, d.s);
  return [
    ...(d.i[ini]?.[1] || "").split(" ").filter(Boolean).map((i) => [i, fin]),
    ...(d.f[fin]?.[1] || "").split(" ").filter(Boolean).map((f) => [ini, f]),
  ].map(([i, f]) => ({ ini: i, fin: f, s: silaba(i, f, d.s) })).filter((x) => x.s && x.s !== s);
}

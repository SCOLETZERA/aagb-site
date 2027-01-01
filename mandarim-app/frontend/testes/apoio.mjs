// Carrega os módulos do app no Node, sem navegador: node testes/<arquivo>.mjs
import { build } from "esbuild";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const publico = (nome) => resolve(raiz, "public", nome);
export const json = (nome) => JSON.parse(readFileSync(publico(nome), "utf8"));

/** modulos: { arquivo de src: [nomes exportados] }; salvo: o que já estaria no localStorage. */
export async function carregarApp(modulos, salvo = {}) {
  const caixa = new Map(Object.entries(salvo).map(([k, v]) => [k, JSON.stringify(v)]));
  globalThis.localStorage = { getItem: (k) => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, String(v)), removeItem: (k) => caixa.delete(k) };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.Audio = class { addEventListener() {} pause() {} async play() {} };
  globalThis.fetch = async (url) => ({ ok: true, json: async () => json(url), text: async () => readFileSync(publico(url), "utf8") });
  const entrada = Object.entries(modulos).map(([m, nomes]) => `export { ${nomes.join(", ")} } from "./src/${m}";`).join("\n");
  const pasta = resolve(raiz, "node_modules/.teste");
  mkdirSync(pasta, { recursive: true });
  const saida = resolve(pasta, `app-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  await build({ stdin: { contents: entrada, resolveDir: raiz }, bundle: true, format: "esm", platform: "node", external: ["react", "react-dom"], outfile: saida, logLevel: "error" });
  return import(pathToFileURL(saida).href);
}

let falhas = 0;
export function confere(nome, ok, detalhe = "") { if (!ok) falhas++; console.log(`${ok ? "ok  " : "ERRO"} ${nome}${ok ? "" : " " + detalhe}`); }
export function fim() { console.log(falhas ? `\n${falhas} falha(s)` : "\ntudo certo"); process.exit(falhas ? 1 : 0); }

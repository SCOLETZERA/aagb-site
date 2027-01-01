// Quadro de escrita: mostra a ordem dos traços e confere o que a pessoa desenha.
// Traços: Make Me a Hanzi / hanzi-writer-data (Arphic Public License), em 128 arquivos carregados só quando precisa.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import { vibrar } from "./store.js";

const fatias = {};
export async function tracosDe(c) {
  const n = c.charCodeAt(0) % 128;
  const d = await (fatias[n] ||= fetch(`hanzi/t/${n}.json`).then((r) => r.json()).catch((e) => { delete fatias[n]; throw e; }));
  if (!d[c]) throw new Error("sem traços");
  return { strokes: d[c].s, medians: d[c].m };
}

const cor = (nome) => getComputedStyle(document.documentElement).getPropertyValue(nome).trim();

/**
 * modo: "ver" mostra o caractere; "guia" e "memoria" conferem o desenho, com ou sem contorno.
 * aoAvisar(texto): mensagens; aoCompletar(erros): caractere pronto; aoCarregar(nº de traços, 0 se não houver dados).
 * ref: { animar(), traco(n) }
 */
const Quadro = forwardRef(function Quadro({ c, modo = "ver", versao = 0, aoAvisar = () => {}, aoCompletar = () => {}, aoCarregar = () => {} }, ref) {
  const alvo = useRef(null), w = useRef(null), total = useRef(0), vez = useRef(0);
  const [situ, setSitu] = useState("carregando");
  const f = useRef({}); f.current = { aoAvisar, aoCompletar, aoCarregar };

  useEffect(() => {
    let vivo = true;
    setSitu("carregando"); w.current = null;
    alvo.current.innerHTML = "";
    tracosDe(c).then((dados) => {
      if (!vivo) return;
      const L = alvo.current.clientWidth || 300;
      total.current = dados.strokes.length;
      w.current = HanziWriter.create(alvo.current, c, {
        width: L, height: L, padding: L * 0.045, showCharacter: false, showOutline: true,
        strokeAnimationSpeed: 1.1, delayBetweenStrokes: 250, drawingWidth: Math.max(6, L / 22), leniency: 1.25, showHintAfterMisses: 2, highlightOnComplete: true,
        strokeColor: cor("--tinta"), outlineColor: cor("--contorno"), highlightColor: cor("--rosa"), drawingColor: cor("--ameixa-e"), radicalColor: cor("--rosa"),
        charDataLoader: () => dados,
      });
      setSitu("pronto"); f.current.aoCarregar(total.current);
    }).catch(() => { if (vivo) { setSitu("sem"); f.current.aoCarregar(0); } });
    return () => { vivo = false; vez.current++; try { w.current?.cancelQuiz(); } catch { /* já tinha terminado */ } };
  }, [c]);

  useEffect(() => {
    const q = w.current;
    if (!q || situ !== "pronto") return;
    vez.current++;
    q.cancelQuiz();
    if (modo === "ver") { q.showOutline({ duration: 0 }); q.showCharacter({ duration: 0 }); return; }
    const guia = modo === "guia";
    q.hideCharacter({ duration: 0 });
    if (guia) q.showOutline({ duration: 0 }); else q.hideOutline({ duration: 0 });
    f.current.aoAvisar(guia ? "Desenhe cada traço seguindo o contorno." : "Agora sem contorno: escreva de memória.");
    q.quiz({
      onCorrectStroke: (d) => { vibrar(10); f.current.aoAvisar(d.strokesRemaining ? `Traço ${d.strokeNum + 1} de ${total.current}. Continue.` : ""); },
      onMistake: (d) => { vibrar(35); f.current.aoAvisar(d.mistakesOnStroke >= 2 ? `Veja a dica do traço ${d.strokeNum + 1}.` : `Quase! Tente o traço ${d.strokeNum + 1} de novo.`); },
      onComplete: (r) => { f.current.aoAvisar(r.totalMistakes ? `Pronto, com ${r.totalMistakes} ${r.totalMistakes === 1 ? "tropeço" : "tropeços"}.` : "Perfeito, sem nenhum erro!"); f.current.aoCompletar(r.totalMistakes); },
    });
  }, [situ, modo, versao]);

  useImperativeHandle(ref, () => ({
    async animar() {
      const q = w.current; if (!q) return;
      const minha = ++vez.current;
      q.cancelQuiz(); q.showOutline({ duration: 0 }); await q.hideCharacter({ duration: 0 });
      await q.animateCharacter();
      return minha === vez.current;
    },
    async traco(n) {
      const q = w.current; if (!q) return;
      const minha = ++vez.current;
      q.cancelQuiz();
      if (n === 0) { q.showOutline({ duration: 0 }); await q.hideCharacter({ duration: 0 }); }
      if (minha === vez.current) await q.animateStroke(n);
    },
  }), []);

  return (
    <div className="quadro" role="img" aria-label={`Quadro para escrever ${c}`}>
      <div className="grade-guia" aria-hidden="true" />
      <div ref={alvo} className="alvo" />
      {situ === "carregando" && <p className="carregando-q">Carregando…</p>}
      {situ === "sem" && <p className="carregando-q"><span lang="zh" className="so-fonte">{c}</span>Não tenho a ordem dos traços deste caractere.</p>}
    </div>
  );
});
export default Quadro;

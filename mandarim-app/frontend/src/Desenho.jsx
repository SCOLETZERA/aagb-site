// Área de desenho com reconhecimento de caracteres (tudo no aparelho).
import { useEffect, useRef, useState } from "react";
import { lerFormas, reconhecer } from "./reconhecer.js";
import { Icone } from "./pecas.jsx";

let base = null, carga = null;
const abrirFormas = () => (carga ||= fetch("hanzi/formas.bin").then((r) => r.arrayBuffer()).then((b) => (base = lerFormas(b))).catch((e) => { carga = null; throw e; }));

/** aoReconhecer(candidatos): chamado a cada traço ([] quando o quadro fica vazio). versao: mude para limpar o quadro. */
export default function Desenho({ aoReconhecer, versao }) {
  const tela = useRef(null), tracos = useRef([]), atual = useRef(null), espera = useRef(0);
  const [n, setN] = useState(0);
  const [pronto, setPronto] = useState(!!base);

  useEffect(() => { abrirFormas().then(() => setPronto(true)).catch(() => {}); return () => clearTimeout(espera.current); }, []);

  function pintar() {
    const c = tela.current, x = c.getContext("2d"), r = window.devicePixelRatio || 1;
    const L = c.clientWidth, A = c.clientHeight;
    if (c.width !== Math.round(L * r)) { c.width = Math.round(L * r); c.height = Math.round(A * r); }
    x.setTransform(r, 0, 0, r, 0, 0);
    x.clearRect(0, 0, L, A);
    x.lineCap = x.lineJoin = "round"; x.lineWidth = 7;
    x.strokeStyle = getComputedStyle(c).color;
    for (const t of [...tracos.current, ...(atual.current ? [atual.current] : [])]) {
      x.beginPath();
      x.moveTo(t[0][0], t[0][1]);
      if (t.length === 1) x.lineTo(t[0][0] + 0.1, t[0][1]);
      for (let i = 1; i < t.length - 1; i++) x.quadraticCurveTo(t[i][0], t[i][1], (t[i][0] + t[i + 1][0]) / 2, (t[i][1] + t[i + 1][1]) / 2);
      if (t.length > 1) x.lineTo(t[t.length - 1][0], t[t.length - 1][1]);
      x.stroke();
    }
  }
  function pensar() {
    setN(tracos.current.length);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => aoReconhecer(base && tracos.current.length ? reconhecer(base, tracos.current, 12) : []), 60);
  }
  useEffect(() => { if (pronto && tracos.current.length) pensar(); }, [pronto]);
  useEffect(() => { tracos.current = []; atual.current = null; setN(0); pintar(); }, [versao]);
  useEffect(() => { const f = () => pintar(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);

  const ponto = (e) => { const r = tela.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function comecar(e) { if (!e.isPrimary) return; tela.current.setPointerCapture?.(e.pointerId); clearTimeout(espera.current); atual.current = [ponto(e)]; pintar(); }
  function mover(e) {
    if (!atual.current || !e.isPrimary) return;
    const novos = e.nativeEvent.getCoalescedEvents?.() || [];
    for (const p of novos.length ? novos : [e]) { const q = ponto(p), u = atual.current[atual.current.length - 1]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) > 1.5) atual.current.push(q); }
    pintar();
  }
  function soltar() { if (!atual.current) return; tracos.current.push(atual.current); atual.current = null; pintar(); pensar(); }
  function desfazer() { tracos.current.pop(); pintar(); pensar(); }
  function limpar() { tracos.current = []; pintar(); pensar(); }

  return (
    <div className="desenho">
      <canvas ref={tela} aria-label="Desenhe um caractere com o dedo" onPointerDown={comecar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} />
      {!n && <p className="desenho-dica" aria-hidden="true">{pronto ? "Desenhe um caractere aqui" : "Carregando os caracteres…"}</p>}
      <div className="desenho-b">
        <button type="button" className="btn-i" aria-label="Desfazer o último traço" disabled={!n} onClick={desfazer}><Icone nome="desfazer" /></button>
        <button type="button" className="btn-i" aria-label="Limpar o desenho" disabled={!n} onClick={limpar}><Icone nome="apagar" /></button>
      </div>
    </div>
  );
}

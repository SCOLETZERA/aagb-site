import { useEffect, useState } from "react";
import { saudacoes as saudacoesLocal, numeros as numerosLocal, tons as tonsLocal } from "./licoes.js";

// ⚠️ TROQUE PELA URL DO SEU BACKEND NO RENDER (se deixar assim, o app usa os dados embutidos, offline)
const API_URL = "https://SEU-PROJETO.onrender.com";
const USAR_API = !API_URL.includes("SEU-PROJETO");

export default function App() {
  const [aba, setAba] = useState("saudacoes");
  const [saudacoes, setSaudacoes] = useState([]);
  const [numeros, setNumeros] = useState([]);
  const [tons, setTons] = useState([]);
  const [carregando, setCarregando] = useState(false);

  const [quiz, setQuiz] = useState(null);
  const [resposta, setResposta] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => { carregarDados(); }, []);

  function usarLocal() {
    setSaudacoes(saudacoesLocal);
    setNumeros(numerosLocal);
    setTons(tonsLocal);
  }

  async function carregarDados() {
    if (!USAR_API) return usarLocal();
    setCarregando(true);
    try {
      const [r1, r2, r3] = await Promise.all([
        fetch(`${API_URL}/api/saudacoes`),
        fetch(`${API_URL}/api/numeros`),
        fetch(`${API_URL}/api/tons`),
      ]);
      setSaudacoes((await r1.json()).licoes);
      setNumeros((await r2.json()).licoes);
      setTons((await r3.json()).licoes);
    } catch (e) {
      usarLocal(); // sem internet: usa dados embutidos
    } finally {
      setCarregando(false);
    }
  }

  async function sortearQuiz() {
    setFeedback(null);
    setResposta("");
    const locais = [...saudacoesLocal, ...numerosLocal];
    const local = () => setQuiz(locais[Math.floor(Math.random() * locais.length)]);
    if (!USAR_API) return local();
    try {
      const r = await fetch(`${API_URL}/api/aleatorio`);
      setQuiz((await r.json()).licao);
    } catch (e) {
      local();
    }
  }

  function verificar() {
    if (!resposta.trim() || !quiz) return;
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
    const ok = norm(quiz.traducao).includes(norm(resposta));
    setFeedback({ ok, msg: ok ? "✅ Acertou!" : `❌ Errado. Resposta: ${quiz.traducao}` });
  }

  if (carregando) return <div className="loading">Carregando... ⏳</div>;

  return (
    <div className="app">
      <div className="header">
        <h1>🇨🇳 Aprender Mandarim</h1>
        <p>Toque nos cards para praticar</p>
      </div>

      {aba === "saudacoes" &&
        saudacoes.map((l) => (
          <div key={l.id} className="card">
            <div className="chars">{l.caracteres}</div>
            <div className="pinyin">{l.pinyin}</div>
            <div className="trad">{l.traducao}</div>
            <div className="expl">{l.explicacao}</div>
            {l.exemplo && (
              <div className="exemplo">
                <div className="chars">{l.exemplo.caracteres}</div>
                <div className="pinyin">{l.exemplo.pinyin}</div>
                <div>{l.exemplo.traducao}</div>
              </div>
            )}
          </div>
        ))}

      {aba === "numeros" &&
        numeros.map((l) => (
          <div key={l.id} className="card">
            <div className="chars">{l.caracteres}</div>
            <div className="pinyin">{l.pinyin}</div>
            <div className="trad">{l.traducao}</div>
            <div className="expl">{l.explicacao}</div>
          </div>
        ))}

      {aba === "tons" &&
        tons.map((l) => (
          <div key={l.id} className="card">
            <div className="chars">{l.simbolo}</div>
            <div className="trad">{l.nome}</div>
            <div className="expl">{l.descricao}</div>
          </div>
        ))}

      {aba === "quiz" && (
        <div className="card">
          <button className="quiz-btn" onClick={sortearQuiz}>🎲 Nova palavra</button>
          {quiz && (
            <>
              <div className="chars" style={{ textAlign: "center", fontSize: 42 }}>{quiz.caracteres}</div>
              <div className="pinyin" style={{ textAlign: "center" }}>{quiz.pinyin}</div>
              <p style={{ fontSize: 13, color: "#666", margin: "12px 0" }}>O que significa em português?</p>
              <input
                className="input"
                placeholder="Digite a tradução..."
                value={resposta}
                onChange={(e) => setResposta(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verificar()}
              />
              <button className="quiz-btn" onClick={verificar} disabled={!resposta}>Verificar</button>
              {feedback && <div className={`feedback ${feedback.ok ? "ok" : "err"}`}>{feedback.msg}</div>}
            </>
          )}
        </div>
      )}

      <div className="nav">
        <button className={aba === "saudacoes" ? "active" : ""} onClick={() => setAba("saudacoes")}>👋 Saud.</button>
        <button className={aba === "numeros" ? "active" : ""} onClick={() => setAba("numeros")}>🔢 Núm.</button>
        <button className={aba === "tons" ? "active" : ""} onClick={() => setAba("tons")}>🎵 Tons</button>
        <button className={aba === "quiz" ? "active" : ""} onClick={() => setAba("quiz")}>🎯 Quiz</button>
      </div>
    </div>
  );
}

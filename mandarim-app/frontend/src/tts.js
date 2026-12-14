// Voz de mandarim embutida (arquivos em public/audio); usa a voz do sistema como reserva.
let manifesto = null;
const carga = fetch("audio/manifest.json").then((r) => r.json()).then((m) => { manifesto = m; }).catch(() => {});
let atual = null;

function sintese(texto) {
  try {
    const s = window.speechSynthesis;
    if (!s) return false;
    s.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = "zh-CN"; u.rate = 0.8;
    s.speak(u);
    return true;
  } catch { return false; }
}

export async function falar(texto) {
  await carga;
  const arq = manifesto && manifesto[texto];
  if (arq) {
    try {
      if (atual) atual.pause();
      atual = new Audio("audio/" + arq);
      await atual.play();
      return true;
    } catch { /* cai para a voz do sistema */ }
  }
  return sintese(texto);
}

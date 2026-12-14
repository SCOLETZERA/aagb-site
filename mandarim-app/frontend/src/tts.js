export function falar(texto) {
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

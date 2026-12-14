import { LocalNotifications } from "@capacitor/local-notifications";
import { PROVERBIOS } from "./data.js";

export async function configurarLembrete(ativo, hora) {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    if (!ativo) return true;
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return false;
    const p = PROVERBIOS[Math.floor(Math.random() * PROVERBIOS.length)];
    await LocalNotifications.schedule({
      notifications: [{ id: 1, title: "今天学中文了吗？ Hora do mandarim", body: `${p.h} — ${p.t}`, schedule: { on: { hour: hora, minute: 0 }, allowWhileIdle: true } }],
    });
    return true;
  } catch { return false; }
}

// Ligação com a parte nativa. O plugin tem o mesmo nome e as mesmas respostas no Android (Java) e no iPhone (Swift).
import { Capacitor, registerPlugin } from "@capacitor/core";

export const noCelular = Capacitor.isPluginAvailable("VozAndroid");
export const noIPhone = Capacitor.getPlatform() === "ios";
/** Nome do sistema nos textos do app. */
export const SISTEMA = noIPhone ? "iPhone" : "Android";
export const ponte = registerPlugin("VozAndroid");

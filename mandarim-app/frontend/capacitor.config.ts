import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mandarim.app",
  appName: "Mandarim",
  webDir: "dist",
  server: { androidScheme: "https", cleartext: false },
  loggingBehavior: "none",
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
};

export default config;

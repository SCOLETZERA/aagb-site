import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mandarim.app",
  appName: "Mandarim",
  webDir: "dist",
  server: { androidScheme: "https" },
};

export default config;

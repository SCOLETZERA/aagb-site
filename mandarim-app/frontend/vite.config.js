import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { target: "chrome80" }, // Android 10 com WebView ainda sem atualizar
  server: { proxy: { "/api": "http://localhost:3000" } },
});

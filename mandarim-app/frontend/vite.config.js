import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { target: ["chrome80", "safari15"] }, // Android 10 com WebView ainda sem atualizar e iOS 15
  server: { proxy: { "/api": "http://localhost:3000" } },
});

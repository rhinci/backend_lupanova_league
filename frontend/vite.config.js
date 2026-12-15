import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self' http://localhost:8000",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
};

export default defineConfig({
  plugins: [react()], // оставь как у тебя
  server: {
    headers: { "X-Content-Type-Options": "nosniff" },
  },
  preview: {
    port: 5173,
    strictPort: true,
    headers: securityHeaders,
  },
});

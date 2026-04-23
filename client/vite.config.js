import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Reads PORT from server/.env so the dev WebSocket proxy matches the backend
 * without maintaining a second copy of the port in client/.env.
 */
function readServerPort() {
  try {
    const envPath = path.resolve(__dirname, '../server/.env');
    if (!fs.existsSync(envPath)) return 3000;
    const text = fs.readFileSync(envPath, 'utf8');
    const match = text.match(/^\s*PORT\s*=\s*(\d+)/m);
    return match ? Number(match[1]) : 3000;
  } catch {
    return 3000;
  }
}

export default defineConfig(() => {
  const backendPort = readServerPort();

  const wsProxy = {
    '/ws': {
      target: `http://127.0.0.1:${backendPort}`,
      ws: true,
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: wsProxy,
    },
    preview: {
      port: 4173,
      proxy: wsProxy,
    },
  };
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/') ||
            id.includes('node_modules/zustand/')
          ) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'ui-icons';
          }
          if (
            id.includes('/src/engine/game/worldData') ||
            id.includes('/src/engine/game/storyData') ||
            id.includes('/src/engine/game/codexData') ||
            id.includes('/src/engine/game/npcSchedule') ||
            id.includes('/src/engine/game/scenarios') ||
            id.includes('/src/engine/game/aiLiteracyQuiz') ||
            id.includes('/src/engine/game/modelRadar') ||
            id.includes('/src/engine/game/dilemmaEvents') ||
            id.includes('/src/engine/game/arenaBattle')
          ) {
            return 'game-lore-data';
          }
          if (
            id.includes('/src/engine/game/virtualMarket') ||
            id.includes('/src/engine/game/economyEngine') ||
            id.includes('/src/engine/game/communications') ||
            id.includes('/src/engine/game/communicationEvents') ||
            id.includes('/src/engine/game/communicationData') ||
            id.includes('/src/engine/game/snapshotShare')
          ) {
            return 'game-sim-engine';
          }
        },
      },
    },
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { port: 5173, open: true },
  build: {
    rollupOptions: {
      output: {
        // Tách vendor thành các chunk riêng: trình duyệt cache được lâu dài,
        // và khi sửa code nghiệp vụ người dùng không phải tải lại toàn bộ thư viện.
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'sonner'],
          'vendor-form': ['react-hook-form', 'zod', '@hookform/resolvers'],
        },
      },
    },
  },
});

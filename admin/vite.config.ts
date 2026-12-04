import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [projectRoot],
        // Переменные и миксины доступны в любом <style lang="scss"> без ручных @use.
        additionalData: (source: string, filename: string) =>
          filename.includes('/src/lib/styles/')
            ? source
            : `@use 'src/lib/styles/abstract' as *;\n${source}`,
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      // API и загруженные файлы проксируем на NestJS в dev-режиме.
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:3000', changeOrigin: true },
    },
  },
})

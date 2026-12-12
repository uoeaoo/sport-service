import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://localhost:3000'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, projectRoot, '')

  // В проде админка живёт по пути /admin/ (site.com/admin), в dev — в корне.
  // Путь задаётся VITE_BASE_PATH, чтобы сборка и nginx совпадали.
  const basePath = process.env.VITE_BASE_PATH || env.VITE_BASE_PATH || '/'
  const base = command === 'build' ? basePath : '/'

  return {
    base,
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
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        // API и загруженные файлы проксируем на NestJS в dev-режиме.
        '/api': { target: proxyTarget, changeOrigin: true },
        '/uploads': { target: proxyTarget, changeOrigin: true },
      },
    },
  }
})

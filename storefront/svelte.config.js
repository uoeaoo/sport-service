import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

/** @type {import("@sveltejs/vite-plugin-svelte").SvelteConfig} */
export default {
  // Подключает SCSS в <style lang="scss"> через CSS-пайплайн Vite
  // (включая additionalData с переменными и миксинами).
  preprocess: vitePreprocess(),
}

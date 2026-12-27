import vue from '@vitejs/plugin-vue'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import Markdown from 'unplugin-vue-markdown/vite'
import { defineConfig } from 'vite'
import generateSitemap from 'vite-ssg-sitemap'
import { posts } from './src/content/posts.ts'

export default defineConfig({
  plugins: [vue({ include: [/\.vue$/, /\.md$/] }), Markdown({ headEnabled: false, wrapperClasses: 'prose', markdownItSetup: (md) => { md.renderer.rules.table_open = () => '<table tabindex="0">'; const image = md.renderer.rules.image!; md.renderer.rules.image = (tokens, index, ...rest) => { tokens[index]!.attrSet('loading', 'lazy'); tokens[index]!.attrSet('decoding', 'async'); return image(tokens, index, ...rest) } } })],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }, dedupe: ['vue'] },
  server: { fs: { allow: ['..'] } },
  css: { transformer: 'lightningcss', lightningcss: { drafts: { customMedia: true } } },
  build: { cssMinify: 'lightningcss', sourcemap: false, license: { fileName: 'open-source-licences.md' } },
  ssr: { noExternal: ['primevue', '@primeuix/themes', 'gsap'] },
  ssgOptions: {
    dirStyle: 'flat',
    formatting: 'minify',
    includedRoutes: (paths) => [...paths.filter((path) => !path.includes(':')), ...posts.map((post) => `/blog/${post.slug}`)],
    onFinished: () => {
      rmSync('dist/.vite', { recursive: true })
      generateSitemap({
        hostname: 'https://jensen-ide.com',
        generateRobotsTxt: false,
        exclude: ['/404', ...posts.filter((post) => !post.ready).map((post) => `/blog/${post.slug}`)],
      })
    },
  },
})

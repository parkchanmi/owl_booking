import { cpSync } from 'node:fs'
import path from 'node:path'
import { mergeConfig } from 'vite'
import baseConfig from './vite.config.js'

// Cloudflare Pages에 올릴 파일을 dist-site에 모은다.
// /: 시작 화면, /plan/: 기획서, /proto/: 샘플 데이터로 움직이는 프로토타입
export default mergeConfig(baseConfig, {
  base: '/proto/',
  build: { outDir: 'dist-site/proto', emptyOutDir: true },
  plugins: [{
    name: 'owlfit-site',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html
        .replace('/src/main.jsx', '/prototype/main.jsx')
        .replace('<html lang="en">', '<html lang="ko">')
        .replace(/<title>.*<\/title>/, '<title>OwlFit 프로토타입</title>\n    <meta name="robots" content="noindex" />'),
    },
    closeBundle() {
      cpSync(path.resolve(import.meta.dirname, 'cloudflare'), path.resolve(import.meta.dirname, 'dist-site'), { recursive: true })
    },
  }],
})

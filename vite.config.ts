import report from './data-research/photo-cache-report.json'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// 默认相对路径（本地 / 任意子目录都能打开）；GitHub Pages 构建时传 PAGES_BASE=/disneyland-pocket/
const base = process.env.PAGES_BASE ?? './'
if (base !== './' && !/^\/([a-z0-9-]+\/)*$/.test(base)) throw Error('PAGES_BASE 需形如 /disneyland-pocket/')

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), {
    name: 'offline-shell',
    apply: 'build',
    writeBundle({dir},bundle) {
      if (!dir) throw Error('缺少生产目录')
      const files=[...Object.keys(bundle).filter(f=>!f.endsWith('.map')),
        'icon.svg','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png',
        ...report.images.map(({localPath})=>{
          if (!/^\/photos\/[a-z0-9-]+\/(subject|sample[123])\.jpg$/.test(localPath)) throw Error('缓存路径异常')
          return localPath.slice(1)
        }),
        // 拍照 Tab 的 9 张姿势模板，同样离线预缓存
        ...readdirSync('public/poses').filter(f=>/^pose-0[1-9]\.jpg$/.test(f)).sort().map(f=>'poses/'+f)]
      const template=readFileSync('scripts/sw.template.js','utf8')
      const version=createHash('sha256').update(template)
      for (const file of files) version.update(file).update(readFileSync(join(dir,file)))
      const worker=template.replace('__REVISION__',version.digest('hex').slice(0,16))
        .replace('__SHELL__',JSON.stringify(files))
      writeFileSync(join(dir,'sw.js'),worker)
    },
  }],
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), {
    name: 'offline-shell',
    apply: 'build',
    writeBundle({dir},bundle) {
      if (!dir) throw Error('缺少生产目录')
      const files=[...Object.keys(bundle).filter(f=>!f.endsWith('.map')),
        'icon.svg','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']
      const template=readFileSync('scripts/sw.template.js','utf8')
      const version=createHash('sha256').update(template)
      for (const file of files) version.update(file).update(readFileSync(join(dir,file)))
      const worker=template.replace('__REVISION__',version.digest('hex').slice(0,16))
        .replace('__SHELL__',JSON.stringify(files))
      writeFileSync(join(dir,'sw.js'),worker)
    },
  }],
})

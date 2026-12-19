// 构建时注入带内容哈希的缓存版本与 Vite 生产文件列表。
const prefix = 'disneyland-pocket-'
const cacheName = prefix + '__REVISION__'
const files = __SHELL__
const base = self.registration.scope
const shell = new Set(files.map(file => new URL(file,base).href))
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...shell].map(url => new Request(url,{cache:'reload'})))))
})
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys = await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith(prefix) && k!==cacheName).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const req=event.request
  if (req.method!=='GET' || !req.url.startsWith(base)) return
  const url=new URL(req.url)
  const page=req.mode==='navigate' && [base,base+'index.html'].includes(url.origin+url.pathname)
  const key=page ? base+'index.html' : req.url
  const photo=req.destination==='image' && key.startsWith(base+'photos/')
  if (!shell.has(key) && !photo) return
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const saved=await cache.match(key)
    if (saved) return saved
    const res=await fetch(req)
    if (res.ok && (!photo || res.headers.get('Content-Type')?.startsWith('image/'))) {
      try { await cache.put(key,res.clone()) } catch { /* 空间不足时仍返回在线资源 */ }
    }
    return res
  })())
})

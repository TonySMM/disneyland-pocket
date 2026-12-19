import { mkdir, readFile, readdir, realpath, writeFile, rename, lstat } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import sharp from 'sharp'
import { places } from '../src/places'

const dry=process.argv.includes('--dry-run')
const sourceDir=resolve('data-research')
const root=resolve('public/photos')
const report=join(sourceDir,'photo-cache-report.json')
// 游乐项目 + 休息 / 互动 / 机位都可以绑定离线图
const known=new Set(places.map(p=>p.id))
// core-verified.json 是调研原始包，已派生为 core-9.json，这里不重复读取
const skip=new Set(['photo-cache-report.json','core-verified.json'])
const hosts=new Set(['static.shanghaidisneyresort.com','upload.wikimedia.org','thumb.wikimedia.org','live.staticflickr.com'])
type Item=Record<string,unknown>
interface Job { rotate?:270; placeId:string; role:string; sourceUrl:string; sourcePage:string; author:string; license:string; licenseUrl:string; localPath:string }
interface CacheRecord extends Job { bytes:number; width:number; height:number; checkedAt:string; httpStatus:number; contentType:string; originalBytes:number }
const jobs=new Map<string,Job>()
const field=(obj:Item,...keys:string[])=>keys.map(k=>obj[k]).find(v=>typeof v==='string') as string|undefined
function add(placeId:string, raw:unknown, index:number, hint='') {
  if (!raw || typeof raw!=='object') return
  const item=raw as Item
  // gap-fill-22.json 用 verificationStatus：verified 与 partial（归属推定）都缓存，界面另行标注
  if (item.status!=='verified' && item.verified!==true && item.verification!=='verified'
    && !['verified','partial'].includes(item.verificationStatus as string)) return
  const sourceUrl=field(item,'thumbnailUrl','thumbUrl','downloadUrl','imageUrl','sourceUrl','url','src')
  if (!sourceUrl) throw Error(placeId+' 的已核实图片缺少 URL')
  const url=new URL(sourceUrl)
  if (!known.has(placeId) || !/^[a-z0-9-]+$/.test(placeId) || url.protocol!=='https:' || !hosts.has(url.hostname) || url.username || url.password || url.port)
    throw Error('不支持的项目或图片来源 '+placeId+' / '+url.hostname)
  const token=(field(item,'role','type') || hint).toLowerCase().replace(/[-_]/g,'')
  const number=token.match(/^(?:sample|example|shot|photo)([123])$/)?.[1]
  const role=number?'sample'+number:/^(subject|main|cover|hero|primary|body|official)$/.test(token)?'subject'
    : !token && index===0?'subject':'sample'+Math.max(1,index)
  if (!/^(subject|sample[123])$/.test(role)) throw Error('每个项目只接受一张本体和三张样例图')
  const localPath='/photos/'+placeId+'/'+role+'.jpg'
  const other=jobs.get(localPath)
  if (other && other.sourceUrl!==sourceUrl) throw Error('图位冲突 '+localPath)
  jobs.set(localPath,{ placeId,role,sourceUrl,localPath,rotate:item.rotate===270?270:undefined,
    sourcePage:field(item,'sourcePage','pageUrl','sourcePageUrl','filePage','page') ?? '',
    author:field(item,'author','credit','photographer') ?? '未署名',
    license:field(item,'license','rights') ?? '未注明授权',licenseUrl:field(item,'licenseUrl') ?? '' })
}
function collect(input:unknown, fallback='') {
  if (Array.isArray(input)) { for (const row of input) collect(row,fallback); return }
  if (!input || typeof input!=='object') return
  const obj=input as Item
  const id=field(obj,'placeId','rideId','id','slug') || fallback
  if (!known.has(id)) {
    for (const [key,value] of Object.entries(obj)) if (known.has(key) ||
      ['places','rides','attractions','projects','items','entries','data','core','images','photos','assets','extras','fills'].includes(key)) collect(value,key)
    return
  }
  const images=obj.assets ?? obj.images ?? obj.photos ?? obj.imageAssets
  if (Array.isArray(images)) images.forEach((v,i)=>add(id,v,i))
  else if (images && typeof images==='object') {
    for (const [name,item] of Object.entries(images)) {
      if (Array.isArray(item)) item.forEach((v,i)=>add(id,v,i+1))
      else add(id,item,0,name)
    }
  } else if (obj.subject || obj.samples || obj.mainImage) {
    add(id,obj.subject ?? obj.mainImage,0,'subject')
    if (Array.isArray(obj.samples)) obj.samples.forEach((v,i)=>add(id,v,i+1))
  } else if (obj.role || obj.imageUrl || obj.sourceUrl) add(id,obj,0)
}
async function download(job:Job) {
  const res=await fetch(job.sourceUrl,{redirect:'error',signal:AbortSignal.timeout(35000),
    headers:{'User-Agent':'DisneylandPocket/0.4 (personal offline travel guide)','Accept':'image/jpeg,image/png,image/webp'}})
  const type=(res.headers.get('content-type')??'').split(';')[0].trim().toLowerCase()
  const max=16*1024*1024
  if (res.status!==200 || !['image/jpeg','image/png','image/webp'].includes(type) || !res.body || Number(res.headers.get('content-length'))>max) {
    await res.body?.cancel()
    throw Error('HTTP '+res.status+' / '+type+' 或文件过大')
  }
  const reader=res.body.getReader(),chunks:Uint8Array[]=[]
  let length=0
  for (;;) {
    const {done,value}=await reader.read()
    if (done) break
    length+=value.byteLength
    if (length>max) { await reader.cancel();throw Error('原图超过 16 MiB') }
    chunks.push(value)
  }
  const raw=Buffer.concat(chunks)
  const encoded=await sharp(raw,{limitInputPixels:80000000,failOn:'error'}).rotate(job.rotate)
    .resize({width:960,height:1280,fit:'inside',withoutEnlargement:true})
    .jpeg({quality:raw.length>3*1024*1024?78:82,mozjpeg:true}).toBuffer({resolveWithObject:true})
  const {width,height}=encoded.info
  if (Math.min(width,height)<140) throw Error('图片过小')
  const record:CacheRecord={...job,bytes:encoded.data.length,width,height,contentType:type,
    httpStatus:res.status,originalBytes:length,checkedAt:new Date().toISOString()}
  return {data:encoded.data,record}
}
async function exists(file:string) {
  try { const info=await lstat(file)
    if (info.isSymbolicLink()) throw Error('拒绝通过链接写入 '+file)
    return true
  } catch (e) { if ((e as NodeJS.ErrnoException).code==='ENOENT') return false; throw e }
}
for (const file of (await readdir(sourceDir)).sort()) {
  if (!file.endsWith('.json') || skip.has(file)) continue
  if ((await lstat(join(sourceDir,file))).isSymbolicLink()) throw Error('拒绝读取链接 '+file)
  const before=jobs.size
  collect(JSON.parse(await readFile(join(sourceDir,file),'utf8')))
  console.log(file,'读取',jobs.size-before,'个已核实图位')
}
if (!dry) {
  // 先验证根目录，再建立项目子目录，避免跟随意外的目录链接。
  if (!(await exists(root))) await mkdir(root)
  if (await realpath(root)!==root) throw Error('图片目录指向工作区之外或存在重定向')
}
const previous:CacheRecord[]=(await exists(report))?JSON.parse(await readFile(report,'utf8')).images:[]
const queue=[...jobs.values()]
const records:CacheRecord[]=[]
let index=0, skipped=0
async function worker() {
  while (index<queue.length) {
    const i=index++,job=queue[i], dir=join(root,job.placeId), file=join(dir,job.role+'.jpg')
    const old=previous.find(v=>v.localPath===job.localPath)
    const found=await exists(file)
    const label='['+(i+1)+'/'+queue.length+'] '+job.localPath
    if (dry) { console.log(label,found?'已有':'待缓存');continue }
    try {
      if (found) {
        if (!old || old.sourceUrl!==job.sourceUrl || old.rotate!==job.rotate) throw Error('现有文件与来源不符，拒绝覆盖')
        const stat=await lstat(file)
        if (stat.size!==old.bytes) throw Error('现有文件大小不匹配')
        await sharp(file).metadata()
        records.push({...old,...job});skipped++
        continue
      }
      await mkdir(dir,{recursive:true})
      if ((await realpath(dir))!==dir) throw Error('拒绝写入重定向目录')
      const {data,record}=await download(job)
      await writeFile(file,data,{flag:'wx'})
      records.push(record)
      console.log(label,record.httpStatus,record.contentType,record.bytes,'bytes')
    } catch (error) {
      console.error(label,(error as Error).message)
      if (old && found) records.push(old)
      process.exitCode=1
    }
    if (job.sourceUrl.includes('wikimedia.org')) await delay(750)
  }
}
await Promise.all(Array.from({length:3},worker))
if (!dry) {
  records.sort((a,b)=>a.localPath.localeCompare(b.localPath))
  const totalBytes=records.reduce((a,b)=>a+b.bytes,0)
  const tmp=report+'.tmp-'+process.pid
  await writeFile(tmp,JSON.stringify({totalBytes,images:records},null,2)+'\n',{flag:'wx'})
  await rename(tmp,report)
  console.log('共',records.length,'张，跳过',skipped,'张，占用',totalBytes,'字节')
}

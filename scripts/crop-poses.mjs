import sharp from 'sharp'
// node scripts/crop-poses.mjs <原图1> … <原图9>
// 逐张检测上下的状态栏 / 深灰底 / 黑色按钮条，只保留中间最长的一段照片内容，输出 public/poses/pose-0N.jpg
const files=process.argv.slice(2)
if (files.length!==9) throw Error('请按顺序传入 9 张原图')
const out='public/poses/'
for (let i=0;i<9;i++){
  const f=files[i]
  const {data,info}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const {width:w,height:h}=info
  const px=(x,y)=>{const k=(y*w+x)*3;return [data[k],data[k+1],data[k+2]]}
  // 边框行：≥80% 像素贴近本行中位色，且中位色是低饱和、不太亮的灰 / 黑（状态栏白字、进度条、底部按钮都算边框；蓝天、亮色照片不算）
  const border=y=>{const row=[];for(let x=0;x<w;x+=2)row.push(px(x,y))
    const med=[0,1,2].map(c=>row.map(p=>p[c]).sort((a,b)=>a-b)[row.length>>1])
    if(Math.max(...med)>150||Math.max(...med)-Math.min(...med)>22)return false
    return row.filter(p=>Math.abs(p[0]-med[0])+Math.abs(p[1]-med[1])+Math.abs(p[2]-med[2])<36).length/row.length>=.8}
  const content=[...Array(h)].map((_,y)=>!border(y))
  let best=[0,0],s=-1
  for(let y=0;y<=h;y++){ if(y<h&&content[y]){if(s<0)s=y} else if(s>=0){ if(y-s>best[1]-best[0])best=[s,y]; s=-1 } }
  let [top,bottom]=best
  let left=0,right=w
  // 向内多收 2px，避免残留暗边的抗锯齿过渡
  if(top>0)top+=2; if(bottom<h)bottom-=2
  const name=out+`pose-0${i+1}.jpg`
  const img=sharp(f).extract({left,top,width:right-left,height:bottom-top}).resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true}).jpeg({quality:82,mozjpeg:true})
  const r=await img.toFile(name)
  console.log(i, `${w}x${h}`, 'crop', {top,bottom,left,right}, '->', r.width+'x'+r.height, (r.size/1024).toFixed(0)+'KB')
}
